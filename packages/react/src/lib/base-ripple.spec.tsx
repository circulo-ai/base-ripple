// @vitest-environment jsdom

import {
  act,
  type ComponentPropsWithoutRef,
  createRef,
  forwardRef,
  type ReactElement,
  type RefCallback,
} from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BaseRipple } from "./base-ripple.js";

type ButtonState = { active: boolean };
type StatefulButtonProps = Omit<
  ComponentPropsWithoutRef<"button">,
  "className"
> & {
  className?: string | ((state: ButtonState) => string | undefined);
};

const StatefulButton = forwardRef<HTMLButtonElement, StatefulButtonProps>(
  function StatefulButton({ className, ...props }, ref) {
    const resolvedClassName =
      typeof className === "function" ? className({ active: true }) : className;

    return <button ref={ref} className={resolvedClassName} {...props} />;
  },
);

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("base-ripple/react", () => {
  it("renders and hydrates without a class when className is omitted", async () => {
    await expectMarkupAndHydration(
      <BaseRipple>Default</BaseRipple>,
      "base-ripple-container",
    );
  });

  it("merges a string className into the SSR and hydrated markup", async () => {
    await expectMarkupAndHydration(
      <BaseRipple className="custom-button">String</BaseRipple>,
      "base-ripple-container custom-button",
    );
  });

  it("resolves a state callback and merges its result during SSR and hydration", async () => {
    await expectMarkupAndHydration(
      <BaseRipple
        as={StatefulButton}
        className={(state) => (state.active ? "state-active" : undefined)}
      >
        Callback
      </BaseRipple>,
      "base-ripple-container state-active",
    );
  });

  it("moves ripple listeners when the rendered element changes", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const buttonRef = createRef<HTMLButtonElement>();
    const anchorRef = createRef<HTMLAnchorElement>();

    try {
      await act(async () =>
        root.render(<BaseRipple ref={buttonRef}>Button</BaseRipple>),
      );
      const button = buttonRef.current;
      if (!button) throw new Error("Expected the button ref");

      await act(async () =>
        root.render(
          <BaseRipple as="a" href="#" ref={anchorRef}>
            Link
          </BaseRipple>,
        ),
      );
      const anchor = anchorRef.current;
      if (!anchor) throw new Error("Expected the anchor ref");
      expect(buttonRef.current).toBeNull();

      for (const element of [button, anchor]) {
        vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
          new DOMRect(0, 0, 100, 40),
        );
        element.dispatchEvent(
          new KeyboardEvent("keydown", { code: "Enter", bubbles: true }),
        );
      }
      expect(button.querySelector(".base-ripple")).toBeNull();
      expect(anchor.querySelector(".base-ripple")).not.toBeNull();
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });

  it("updates the ripple start when only startFrom changes", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    try {
      await act(async () =>
        root.render(<BaseRipple rippleOptions={{ origin: "center" }} />),
      );
      const button = container.querySelector("button");
      if (!button) throw new Error("Expected the ripple button");
      vi.spyOn(button, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 100, 40),
      );

      const pressAndGetStart = () => {
        button.dispatchEvent(
          new PointerEvent("pointerdown", {
            button: 0,
            pointerId: 1,
            clientX: 10,
            clientY: 10,
            bubbles: true,
          }),
        );
        return button
          .querySelector<HTMLElement>(".base-ripple")
          ?.style.getPropertyValue("--base-ripple-keyframes-from-x");
      };

      expect(pressAndGetStart()).toBe("10px");
      await act(async () =>
        root.render(
          <BaseRipple
            rippleOptions={{ origin: "center", startFrom: "center" }}
          />,
        ),
      );
      expect(pressAndGetStart()).toBe("50px");
    } finally {
      await act(async () => root.unmount());
      container.remove();
    }
  });

  it("cleans up a replaced callback ref and attaches its replacement", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    const cleanup = vi.fn();
    const first = vi.fn<RefCallback<HTMLButtonElement>>(() => cleanup);
    const second = vi.fn();

    try {
      await act(async () =>
        root.render(<BaseRipple ref={first}>Button</BaseRipple>),
      );
      const button = container.querySelector("button");
      expect(first).toHaveBeenCalledWith(button);

      await act(async () =>
        root.render(<BaseRipple ref={second}>Button</BaseRipple>),
      );
      expect(cleanup).toHaveBeenCalledOnce();
      expect(first).toHaveBeenCalledOnce();
      expect(second).toHaveBeenCalledWith(button);
    } finally {
      await act(async () => root.unmount());
    }

    expect(second).toHaveBeenLastCalledWith(null);
  });
});

async function expectMarkupAndHydration(
  element: ReactElement,
  expectedClass: string,
) {
  const serverMarkup = renderToString(element);
  expect(serverMarkup).toContain(`class="${expectedClass}"`);
  expect(serverMarkup).not.toContain("undefined");

  const container = document.createElement("div");
  container.innerHTML = serverMarkup;
  document.body.append(container);

  const consoleError = vi
    .spyOn(console, "error")
    .mockImplementation(() => undefined);
  let root: Root | undefined;

  try {
    await act(async () => {
      root = hydrateRoot(container, element);
    });

    const button = container.querySelector("button");
    expect(button?.className).toBe(expectedClass);
    expect(consoleError).not.toHaveBeenCalled();
  } finally {
    if (root) await act(async () => root?.unmount());
    consoleError.mockRestore();
    container.remove();
  }
}
