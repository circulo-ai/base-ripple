// region TYPES

export type AttachBaseRippleOptions = {
  origin?: "pointer" | "center";
  startFrom?: "pointer" | "center";
  sizeOffset?: number;
  fadeIn?: boolean;
  attributes?: Record<string, string>;
};

type RippleKeyframes = {
  from: {
    x: number;
    y: number;
  };
  to: {
    size: number;
    x: number;
    y: number;
  };
};

type Dispose = () => void;

type GlobalHandlers = {
  fadeAll: () => void;
  fadeFromPointer: (event: PointerEvent) => void;
};

// endregion TYPES
// region GLOBALS

const globalHandlersByDocument = new WeakMap<
  Document,
  { handlers: Set<GlobalHandlers>; dispose: Dispose }
>();

function registerGlobalHandlers(
  document: Document,
  handler: GlobalHandlers,
): Dispose {
  const view = document.defaultView;
  if (!view) return () => {};

  let state = globalHandlersByDocument.get(document);
  if (!state) {
    const handlers = new Set<GlobalHandlers>();
    const fadeAll = () => {
      for (const listener of handlers) listener.fadeAll();
    };
    const fadeFromPointer = (event: PointerEvent) => {
      for (const listener of handlers) listener.fadeFromPointer(event);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") fadeAll();
    };

    view.addEventListener("blur", fadeAll);
    view.addEventListener("pagehide", fadeAll);
    view.addEventListener("beforeunload", fadeAll);
    view.addEventListener("pointerup", fadeFromPointer, { passive: true });
    view.addEventListener("pointercancel", fadeFromPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    state = {
      handlers,
      dispose: () => {
        view.removeEventListener("blur", fadeAll);
        view.removeEventListener("pagehide", fadeAll);
        view.removeEventListener("beforeunload", fadeAll);
        view.removeEventListener("pointerup", fadeFromPointer);
        view.removeEventListener("pointercancel", fadeFromPointer);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      },
    };
    globalHandlersByDocument.set(document, state);
  }

  const { handlers, dispose } = state;
  handlers.add(handler);
  return () => {
    if (handlers.delete(handler) && handlers.size === 0) {
      dispose();
      globalHandlersByDocument.delete(document);
    }
  };
}

// endregion GLOBALS
// region MAIN

export function attachBaseRipple(
  container: HTMLElement,
  {
    origin = "pointer",
    startFrom = "pointer",
    sizeOffset = 0,
    fadeIn = false,
    attributes,
  }: AttachBaseRippleOptions = {},
): Dispose {
  const { ownerDocument } = container;
  const view = ownerDocument.defaultView;
  const mediaQuery = view?.matchMedia?.(REDUCED_MOTION_QUERY);
  const ripples = new Set<HTMLSpanElement>();
  const pendingFadeCleanups = new Map<HTMLSpanElement, Dispose>();
  const activePointerRipples = new Map<number, HTMLSpanElement>();
  const activeKeyRipples = new Map<string, HTMLSpanElement>();
  let pointerDownInstalled = false;
  let reducedMotion = mediaQuery?.matches ?? false;

  const createRippleKeyframes = (
    containerRect: DOMRect,
    pointerX: number,
    pointerY: number,
  ): RippleKeyframes => {
    const { width, height } = containerRect;
    const pointer = { x: pointerX, y: pointerY };
    const center = { x: width / 2, y: height / 2 };
    const from = startFrom === "center" ? center : pointer;
    const destination = origin === "center" ? center : pointer;
    const diameter =
      origin === "center"
        ? rectBoundingCircleDiameter(width, height)
        : rectBoundingCircleDiameterFromPoint(
            width,
            height,
            pointerX,
            pointerY,
          );

    return { from, to: { ...destination, size: diameter + sizeOffset } };
  };

  const createPointerRipple = (event: PointerEvent) => {
    if (event.defaultPrevented) return;
    if (event.button !== 0 || activePointerRipples.has(event.pointerId)) return;
    if (isDisabled(container)) return;
    if (reducedMotion) return;

    const containerRect = container.getBoundingClientRect();
    const rippleKeyframes = createRippleKeyframes(
      containerRect,
      event.clientX - containerRect.x,
      event.clientY - containerRect.y,
    );

    const ripple = createRipple(ownerDocument, {
      rippleKeyframes,
      fadeIn,
      attributes,
    });
    if (!ripple) return;

    ripples.add(ripple);
    activePointerRipples.set(event.pointerId, ripple);
    container.appendChild(ripple);
  };

  const createKeyRipple = (event: KeyboardEvent) => {
    if (event.defaultPrevented) return;
    if (isDisabled(container)) return;
    if (reducedMotion) return;

    if (event.repeat) return;
    if (activeKeyRipples.has(event.code)) return;
    if (!isActivationKey(event.code)) return;
    if (
      view &&
      event.target instanceof view.Element &&
      event.target.closest(editableSelector)
    )
      return;

    const containerRect = container.getBoundingClientRect();
    const rippleKeyframes = createRippleKeyframes(
      containerRect,
      containerRect.width / 2,
      containerRect.height / 2,
    );

    const ripple = createRipple(ownerDocument, {
      rippleKeyframes,
      fadeIn,
      attributes,
    });
    if (!ripple) return;

    ripples.add(ripple);
    activeKeyRipples.set(event.code, ripple);
    container.appendChild(ripple);
  };

  const fadeRipple = (ripple: HTMLSpanElement) => {
    const remove = () => {
      pendingFadeCleanups.get(ripple)?.();
      pendingFadeCleanups.delete(ripple);
      ripples.delete(ripple);
      ripple.remove();
    };
    ripple.style.opacity = "0";

    if (typeof ripple.getAnimations === "function") {
      const transition = ripple
        .getAnimations()
        .find(
          (animation) =>
            "transitionProperty" in animation &&
            animation.transitionProperty === "opacity",
        );
      if (transition) void transition.finished.then(remove, remove);
      else remove();
      return;
    }

    if (!view) {
      remove();
      return;
    }

    const transitionTime = getOpacityTransitionTime(
      view.getComputedStyle(ripple),
    );
    if (transitionTime <= 0) {
      remove();
      return;
    }

    const onTransitionSettled = (event: TransitionEvent) => {
      if (event.propertyName === "opacity") remove();
    };
    ripple.addEventListener("transitionend", onTransitionSettled);
    ripple.addEventListener("transitioncancel", onTransitionSettled);

    // Allow time for the last frame before cleaning up a missing transition event.
    const timeout = view.setTimeout(remove, transitionTime + 50);
    pendingFadeCleanups.set(ripple, () => {
      view.clearTimeout(timeout);
      ripple.removeEventListener("transitionend", onTransitionSettled);
      ripple.removeEventListener("transitioncancel", onTransitionSettled);
    });
  };

  const fadeActivePointerRipple = (event: PointerEvent) => {
    const rippleToFade = activePointerRipples.get(event.pointerId);
    if (!rippleToFade) return;
    fadeRipple(rippleToFade);
    activePointerRipples.delete(event.pointerId);
  };

  const fadeActiveKeyRipple = (event: KeyboardEvent) => {
    const rippleToFade = activeKeyRipples.get(event.code);
    if (!rippleToFade) return;
    fadeRipple(rippleToFade);
    activeKeyRipples.delete(event.code);
  };

  const fadeAllActiveKeyRipples = () => {
    for (const ripple of activeKeyRipples.values()) fadeRipple(ripple);
    activeKeyRipples.clear();
  };

  const fadeAllActiveRipples = () => {
    for (const ripple of activePointerRipples.values()) fadeRipple(ripple);
    activePointerRipples.clear();
    fadeAllActiveKeyRipples();
  };

  const removeAllRipples = () => {
    for (const cleanup of pendingFadeCleanups.values()) cleanup();
    pendingFadeCleanups.clear();
    for (const ripple of ripples) {
      ripple.remove();
    }
    ripples.clear();
    activePointerRipples.clear();
    activeKeyRipples.clear();
  };

  const addPointerDownListener = () => {
    if (pointerDownInstalled) return;
    container.addEventListener("pointerdown", createPointerRipple, {
      passive: true,
    });
    pointerDownInstalled = true;
  };

  const removePointerDownListener = () => {
    if (!pointerDownInstalled) return;
    container.removeEventListener("pointerdown", createPointerRipple);
    pointerDownInstalled = false;
  };

  const unsubscribeReducedMotion = observeReducedMotion(
    mediaQuery,
    (nextReducedMotion) => {
      if (reducedMotion === nextReducedMotion) return;
      reducedMotion = nextReducedMotion;
      if (reducedMotion) {
        removePointerDownListener();
        removeAllRipples();
      } else {
        addPointerDownListener();
      }
    },
  );

  const keyUpHandler = (event: KeyboardEvent) => {
    if (!isActivationKey(event.code)) return;
    fadeActiveKeyRipple(event);
  };

  const focusOutHandler = (event: FocusEvent) => {
    if (
      view &&
      event.relatedTarget instanceof view.Node &&
      container.contains(event.relatedTarget)
    )
      return;
    fadeAllActiveKeyRipples();
  };

  if (!reducedMotion) addPointerDownListener();
  container.addEventListener("keyup", keyUpHandler);
  container.addEventListener("keydown", createKeyRipple);
  container.addEventListener("focusout", focusOutHandler);
  container.addEventListener("contextmenu", fadeAllActiveRipples);
  container.addEventListener("pointerleave", fadeActivePointerRipple, {
    passive: true,
  });

  const unregisterGlobalHandlers = registerGlobalHandlers(ownerDocument, {
    fadeAll: fadeAllActiveRipples,
    fadeFromPointer: fadeActivePointerRipple,
  });

  return () => {
    unsubscribeReducedMotion();
    removePointerDownListener();
    container.removeEventListener("keyup", keyUpHandler);
    container.removeEventListener("keydown", createKeyRipple);
    container.removeEventListener("focusout", focusOutHandler);
    container.removeEventListener("contextmenu", fadeAllActiveRipples);
    container.removeEventListener("pointerleave", fadeActivePointerRipple);
    unregisterGlobalHandlers();
    removeAllRipples();
  };
}

// endregion MAIN
// region REDUCED MOTION

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function observeReducedMotion(
  mediaQueryList: MediaQueryList | undefined,
  onChange: (nextReducedMotion: boolean) => void,
): Dispose {
  if (!mediaQueryList) return () => {};

  const handler = (event: MediaQueryListEvent) => onChange(event.matches);

  if (typeof mediaQueryList.addEventListener === "function") {
    mediaQueryList.addEventListener("change", handler);
    return () => mediaQueryList.removeEventListener("change", handler);
  }

  if (typeof mediaQueryList.addListener === "function") {
    mediaQueryList.addListener(handler);
    return () => mediaQueryList.removeListener(handler);
  }

  return () => {};
}

// endregion REDUCED MOTION
// region OTHER UTILITIES

function getOpacityTransitionTime(style: CSSStyleDeclaration) {
  const properties = style.transitionProperty
    .split(",")
    .map((property) => property.trim());
  const index = Math.max(
    properties.lastIndexOf("opacity"),
    properties.lastIndexOf("all"),
  );
  if (index < 0) return 0;

  return (
    getTransitionTime(style.transitionDuration, index) +
    getTransitionTime(style.transitionDelay, index)
  );
}

function getTransitionTime(times: string, index: number) {
  const values = times.split(",");
  const value = values[index % values.length].trim();
  const time = Number.parseFloat(value) || 0;
  return value.endsWith("ms") ? time : time * 1000;
}

function createRipple(
  document: Document,
  {
    rippleKeyframes,
    fadeIn,
    attributes,
  }: {
    rippleKeyframes: RippleKeyframes;
    fadeIn: boolean;
    attributes: Record<string, string> | undefined;
  },
): HTMLSpanElement | null {
  if (!Number.isFinite(rippleKeyframes.to.size) || rippleKeyframes.to.size <= 0)
    return null;

  const ripple = document.createElement("span");
  if (attributes)
    for (const [key, value] of Object.entries(attributes))
      ripple.setAttribute(key, value);

  ripple.setAttribute("aria-hidden", "true");
  ripple.classList.add("base-ripple");
  if (fadeIn) ripple.classList.add("base-ripple-fade-in");
  ripple.style.width = rippleKeyframes.to.size + "px";
  ripple.style.height = rippleKeyframes.to.size + "px";
  ripple.style.setProperty(
    "--base-ripple-keyframes-from-x",
    rippleKeyframes.from.x + "px",
  );
  ripple.style.setProperty(
    "--base-ripple-keyframes-from-y",
    rippleKeyframes.from.y + "px",
  );
  ripple.style.setProperty(
    "--base-ripple-keyframes-to-x",
    rippleKeyframes.to.x + "px",
  );
  ripple.style.setProperty(
    "--base-ripple-keyframes-to-y",
    rippleKeyframes.to.y + "px",
  );

  return ripple;
}

function isDisabled(element: HTMLElement) {
  return (
    element.matches(":disabled") ||
    element.getAttribute("aria-disabled")?.toLowerCase() === "true" ||
    ("disabled" in element && Boolean(element.disabled))
  );
}

function isActivationKey(code: string) {
  return code === "Space" || code === "Enter" || code === "NumpadEnter";
}

const editableSelector =
  "input:not([type])," +
  'input[type="text"],' +
  'input[type="search"],' +
  'input[type="url"],' +
  'input[type="tel"],' +
  'input[type="email"],' +
  'input[type="password"],' +
  'input[type="number"],' +
  'input[type="date"],' +
  'input[type="time"],' +
  'input[type="datetime-local"],' +
  'input[type="month"],' +
  'input[type="week"],' +
  "textarea," +
  "[contenteditable]";

function rectBoundingCircleDiameter(width: number, height: number) {
  return Math.sqrt(width * width + height * height);
}

function rectBoundingCircleDiameterFromPoint(
  width: number,
  height: number,
  x: number,
  y: number,
) {
  const dx = Math.max(x, width - x);
  const dy = Math.max(y, height - y);

  return 2 * Math.sqrt(dx * dx + dy * dy);
}

// endregion OTHER UTILITIES
