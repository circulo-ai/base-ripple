"use client";

import { attachBaseRipple, AttachBaseRippleOptions } from "@base-ripple/core";
import React, {
  ComponentPropsWithoutRef,
  ComponentPropsWithRef,
  ElementType,
  ForwardedRef,
  ReactElement,
} from "react";

// region TYPES

type PolymorphicAs<E extends ElementType> = { as?: E };

type PolymorphicOmit<E extends ElementType, P> = keyof (PolymorphicAs<E> & P);

type PolymorphicComponentProps<E extends ElementType, P> = P &
  PolymorphicAs<E> &
  Omit<ComponentPropsWithoutRef<E>, PolymorphicOmit<E, P>>;

type PolymorphicComponentRef<E extends ElementType> =
  ComponentPropsWithRef<E>["ref"];

type RippleProps = {
  rippleOptions?: AttachBaseRippleOptions;
};

type RippleComponent = <E extends ElementType = "button">(
  props: PolymorphicComponentProps<E, RippleProps> & {
    ref?: PolymorphicComponentRef<E>;
  },
) => ReactElement | null;

// endregion TYPES
// region MAIN

const DEFAULT_RIPPLE_OPTIONS: AttachBaseRippleOptions = {};
const RIPPLE_CONTAINER_CLASS = "base-ripple-container";

function Ripple(
  {
    rippleOptions = DEFAULT_RIPPLE_OPTIONS,
    as: Component = "button",
    className,
    children,
    ...restProps
  }: PolymorphicComponentProps<ElementType, RippleProps>,
  ref: ForwardedRef<unknown>,
) {
  const [container, setContainer] = React.useState<HTMLElement | null>(null);
  const mergedRef = React.useMemo(() => {
    let cleanup: (() => void) | undefined;

    return (node: HTMLElement | null) => {
      const ElementConstructor =
        node?.ownerDocument?.defaultView?.HTMLElement ?? HTMLElement;
      setContainer(node instanceof ElementConstructor ? node : null);
      if (typeof ref === "function") {
        if (node === null && cleanup) {
          cleanup();
          cleanup = undefined;
        } else {
          const result = ref(node);
          cleanup = typeof result === "function" ? result : undefined;
        }
      } else if (ref) {
        try {
          ref.current = node;
        } catch {
          // Some consumers pass read-only ref objects.
        }
      }
    };
  }, [ref]);

  React.useEffect(() => {
    if (!container) return;
    return attachBaseRipple(container, rippleOptions);
  }, [container, serializeOptions(rippleOptions)]);

  // Keep text as a reconciled child node so React doesn't clear imperative
  // ripple spans when the text changes.
  const stableChildren =
    typeof children === "string" || typeof children === "number"
      ? React.createElement(React.Fragment, null, children)
      : children;

  return React.createElement(
    Component,
    { ref: mergedRef, className: mergeClassName(className), ...restProps },
    stableChildren,
  );
}

export const BaseRipple = React.forwardRef(Ripple) as RippleComponent;

function mergeClassName<ClassName>(
  className: ClassName,
): MergedClassName<ClassName> {
  if (typeof className === "function") {
    return ((...args: unknown[]) =>
      joinClassNames(
        RIPPLE_CONTAINER_CLASS,
        Reflect.apply(className, undefined, args),
      )) as MergedClassName<ClassName>;
  }

  return joinClassNames(
    RIPPLE_CONTAINER_CLASS,
    className,
  ) as MergedClassName<ClassName>;
}

type MergedClassName<ClassName> = ClassName extends (
  ...args: infer Args
) => unknown
  ? (...args: Args) => string
  : string;

function joinClassNames(...classNames: unknown[]) {
  return classNames
    .filter((className): className is string => typeof className === "string")
    .map((className) => className.trim())
    .filter(Boolean)
    .join(" ");
}

// endregion MAIN
// region OTHER UTILITIES

function serializeOptions({
  origin = "pointer",
  startFrom = "pointer",
  sizeOffset = 0,
  fadeIn = false,
  attributes = {},
}: AttachBaseRippleOptions) {
  return JSON.stringify([
    origin,
    startFrom,
    sizeOffset,
    fadeIn,
    Object.keys(attributes)
      .sort()
      .map((key) => [key, attributes[key]]),
  ]);
}

// endregion OTHER UTILITIES
