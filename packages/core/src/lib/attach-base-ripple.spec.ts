// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  attachBaseRipple,
  type AttachBaseRippleOptions,
} from "./attach-base-ripple.js";

const disposers: Array<() => void> = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("base-ripple/core", () => {
  it("moves the ripple from the press to the center and merges custom attributes", () => {
    const button = setup({
      origin: "center",
      fadeIn: true,
      attributes: {
        class: "custom",
        style: "color: red",
        "aria-hidden": "false",
      },
    });
    pointerDown(button);

    const ripple = button.querySelector<HTMLElement>(".base-ripple");
    expect(ripple?.classList.contains("custom")).toBe(true);
    expect(ripple?.classList.contains("base-ripple-fade-in")).toBe(true);
    expect(ripple?.getAttribute("aria-hidden")).toBe("true");
    expect(ripple?.style.color).toBe("red");
    expect(
      ripple?.style.getPropertyValue("--base-ripple-keyframes-from-x"),
    ).toBe("10px");
    expect(
      ripple?.style.getPropertyValue("--base-ripple-keyframes-from-y"),
    ).toBe("10px");
    expect(ripple?.style.getPropertyValue("--base-ripple-keyframes-to-x")).toBe(
      "50px",
    );
    expect(ripple?.style.getPropertyValue("--base-ripple-keyframes-to-y")).toBe(
      "30px",
    );
    expect(parseFloat(ripple?.style.width ?? "")).toBeCloseTo(
      Math.hypot(100, 60),
    );
  });

  it("can start and end at the center on an off-center press", () => {
    const button = setup({ startFrom: "center", origin: "center" });
    pointerDown(button);

    const ripple = button.querySelector<HTMLElement>(".base-ripple");
    expect(
      ripple?.style.getPropertyValue("--base-ripple-keyframes-from-x"),
    ).toBe("50px");
    expect(
      ripple?.style.getPropertyValue("--base-ripple-keyframes-from-y"),
    ).toBe("30px");
    expect(ripple?.style.getPropertyValue("--base-ripple-keyframes-to-x")).toBe(
      "50px",
    );
    expect(ripple?.style.getPropertyValue("--base-ripple-keyframes-to-y")).toBe(
      "30px",
    );
  });

  it.each([-1000, Infinity, NaN])(
    "skips a ripple with an invalid size offset of %s",
    (sizeOffset) => {
      const button = setup({ sizeOffset });
      pointerDown(button);
      expect(button.querySelector(".base-ripple")).toBeNull();
    },
  );

  it("ignores a button disabled by a fieldset even when aria-disabled is false", () => {
    const button = setup();
    const fieldset = document.createElement("fieldset");
    fieldset.disabled = true;
    button.setAttribute("aria-disabled", "false");
    document.body.append(fieldset);
    fieldset.append(button);

    pointerDown(button);
    button.dispatchEvent(
      new KeyboardEvent("keydown", { code: "Space", bubbles: true }),
    );
    expect(button.querySelector(".base-ripple")).toBeNull();
  });

  it("ignores secondary presses and releases a ripple without a CSS transition", () => {
    const button = setup();
    pointerDown(button, 2);
    expect(button.querySelector(".base-ripple")).toBeNull();

    pointerDown(button);
    pointerDown(button);
    expect(button.querySelectorAll(".base-ripple")).toHaveLength(1);
    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
    expect(button.querySelector(".base-ripple")).toBeNull();
  });

  it("uses touch events when Pointer Events are unavailable", () => {
    const restoreInputMode = forceInputMode("touch");
    const button = setup();
    disposers.push(restoreInputMode);

    button.dispatchEvent(
      createTouchEvent("touchstart", [
        { identifier: 4, clientX: 20, clientY: 30 },
      ]),
    );

    const ripple = button.querySelector<HTMLElement>(".base-ripple");
    expect(ripple).not.toBeNull();
    expect(
      ripple?.style.getPropertyValue("--base-ripple-keyframes-from-x"),
    ).toBe("10px");

    window.dispatchEvent(
      createTouchEvent("touchend", [
        { identifier: 4, clientX: 20, clientY: 30 },
      ]),
    );
    expect(button.querySelector(".base-ripple")).toBeNull();
  });

  it("uses mouse events when Pointer Events and touch input are unavailable", () => {
    const restoreInputMode = forceInputMode("mouse");
    const button = setup();
    disposers.push(restoreInputMode);
    button.dispatchEvent(
      new MouseEvent("mousedown", {
        button: 0,
        clientX: 20,
        clientY: 30,
        bubbles: true,
      }),
    );
    expect(button.querySelector(".base-ripple")).not.toBeNull();

    window.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
    expect(button.querySelector(".base-ripple")).toBeNull();
  });

  it("releases a ripple in an iframe through that document's own window", () => {
    const iframe = document.createElement("iframe");
    document.body.append(iframe);
    const ownerDocument = iframe.contentDocument;
    const view = ownerDocument?.defaultView;
    if (!ownerDocument || !view)
      throw new Error("Expected the iframe document");
    const button = setup(undefined, ownerDocument);
    pointerDown(button);
    expect(button.querySelector(".base-ripple")).not.toBeNull();

    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
    expect(button.querySelector(".base-ripple")).not.toBeNull();
    view.dispatchEvent(new view.PointerEvent("pointerup", { pointerId: 1 }));
    expect(button.querySelector(".base-ripple")).toBeNull();
  });

  it("ignores unrelated durations when the opacity transition takes zero time", () => {
    const button = setup();
    pointerDown(button);
    const ripple = button.querySelector<HTMLElement>(".base-ripple");
    if (!ripple) throw new Error("Expected a ripple on press");
    Object.defineProperty(ripple, "getAnimations", { value: undefined });
    ripple.style.transitionProperty = "opacity, transform";
    ripple.style.transitionDuration = "0s, 600ms";

    window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
    expect(ripple.isConnected).toBe(false);
  });

  it("removes a ripple when a legacy browser emits no transition event", () => {
    vi.useFakeTimers();
    try {
      const button = setup();
      pointerDown(button);
      const ripple = button.querySelector<HTMLElement>(".base-ripple");
      if (!ripple) throw new Error("Expected a ripple on press");
      Object.defineProperty(ripple, "getAnimations", { value: undefined });
      ripple.style.transitionProperty = "opacity";
      ripple.style.transitionDuration = "200ms";
      ripple.style.transitionDelay = "0.1s";

      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
      vi.advanceTimersByTime(299);
      expect(ripple.isConnected).toBe(true);
      vi.runAllTimers();
      expect(ripple.isConnected).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(["finished", "canceled"])(
    "removes a ripple once its opacity transition is %s",
    async (result) => {
      const button = setup();
      pointerDown(button);
      const ripple = button.querySelector<HTMLElement>(".base-ripple");
      if (!ripple) throw new Error("Expected a ripple on press");
      const finished =
        result === "finished"
          ? Promise.resolve()
          : Promise.reject(new Error("Canceled"));
      Object.defineProperty(ripple, "getAnimations", {
        value: () => [{ transitionProperty: "opacity", finished }],
      });

      window.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1 }));
      expect(ripple.isConnected).toBe(true);
      expect(ripple.style.opacity).toBe("0");
      await finished.catch(() => undefined);
      expect(ripple.isConnected).toBe(false);
    },
  );

  it("clears a keyboard ripple when focus leaves before keyup", () => {
    const button = setup();
    button.dispatchEvent(
      new KeyboardEvent("keydown", { code: "Space", bubbles: true }),
    );
    expect(button.querySelector(".base-ripple")).not.toBeNull();
    button.dispatchEvent(
      new FocusEvent("focusout", {
        relatedTarget: document.body,
        bubbles: true,
      }),
    );
    expect(button.querySelector(".base-ripple")).toBeNull();
  });

  it("removes existing ripples when reduced motion is enabled", () => {
    const mediaQuery = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal("matchMedia", () => mediaQuery);
    const button = setup();
    pointerDown(button);
    expect(button.querySelector(".base-ripple")).not.toBeNull();

    mediaQuery.dispatchEvent(
      Object.assign(new Event("change"), { matches: true }),
    );
    pointerDown(button);
    expect(button.querySelector(".base-ripple")).toBeNull();
  });
});

function setup(options?: AttachBaseRippleOptions, ownerDocument = document) {
  const button = ownerDocument.createElement("button");
  vi.spyOn(button, "getBoundingClientRect").mockReturnValue(
    new DOMRect(10, 20, 100, 60),
  );
  ownerDocument.body.append(button);
  disposers.push(attachBaseRipple(button, options));
  return button;
}

function pointerDown(button: HTMLElement, mouseButton = 0) {
  button.dispatchEvent(
    new PointerEvent("pointerdown", {
      button: mouseButton,
      pointerId: 1,
      clientX: 20,
      clientY: 30,
      bubbles: true,
    }),
  );
}

function forceInputMode(inputMode: "touch" | "mouse") {
  const view = window;
  const pointerDescriptor = Object.getOwnPropertyDescriptor(
    view,
    "PointerEvent",
  );
  const touchDescriptor = Object.getOwnPropertyDescriptor(view, "ontouchstart");
  const maxTouchPointsDescriptor = Object.getOwnPropertyDescriptor(
    view.navigator,
    "maxTouchPoints",
  );

  Object.defineProperty(view, "PointerEvent", {
    configurable: true,
    value: undefined,
  });
  if (inputMode === "touch") {
    Object.defineProperty(view, "ontouchstart", {
      configurable: true,
      value: null,
    });
  } else {
    Reflect.deleteProperty(view, "ontouchstart");
    Object.defineProperty(view.navigator, "maxTouchPoints", {
      configurable: true,
      value: 0,
    });
  }

  return () => {
    if (pointerDescriptor)
      Object.defineProperty(view, "PointerEvent", pointerDescriptor);
    else Reflect.deleteProperty(view, "PointerEvent");
    if (touchDescriptor)
      Object.defineProperty(view, "ontouchstart", touchDescriptor);
    else Reflect.deleteProperty(view, "ontouchstart");
    if (maxTouchPointsDescriptor)
      Object.defineProperty(
        view.navigator,
        "maxTouchPoints",
        maxTouchPointsDescriptor,
      );
    else Reflect.deleteProperty(view.navigator, "maxTouchPoints");
  };
}

function createTouchEvent(
  type: "touchstart" | "touchend",
  changedTouches: Array<Pick<Touch, "identifier" | "clientX" | "clientY">>,
) {
  const touchList = Object.assign(changedTouches, {
    item: (index: number) => changedTouches[index] ?? null,
  }) as unknown as TouchList;
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, "changedTouches", { value: touchList });
  return event;
}
