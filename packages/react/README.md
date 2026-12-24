# @base-ripple/react

React wrapper for Base Ripple. Use this package when you want a declarative
component that attaches the ripple behavior from `@base-ripple/core`.

Demo: <https://base-ripple.vercel.app/>

## Install

```bash
npm i @base-ripple/react
```

The package supports React 16.8 through React 19 and installs
`@base-ripple/core` as a dependency.

## Quick start (React)

```tsx
import "@base-ripple/react/styles.css";
import { BaseRipple } from "@base-ripple/react";

export function Example() {
  return <BaseRipple>Click me</BaseRipple>;
}
```

## Styles

Import the default stylesheet in CSS or in your bundled JavaScript entry point.

```css
@import "@base-ripple/react/styles.css";
```

`BaseRipple` adds `.base-ripple-container` to the rendered element. Style the
generated `.base-ripple` spans to adjust color, timing, or starting size. The
[Core styling guide](https://github.com/circulo-ai/base-ripple/blob/main/packages/core/README.md#styles)
has the CSS hooks and examples.

## ESM, tree shaking, and SSR

This package ships as ESM, so production bundlers can tree-shake unused
JavaScript exports. The stylesheet is marked as a side effect; keep its import
so the ripple styles remain in the bundle.

`BaseRipple` is SSR-compatible: the host element can render on the server, and
the ripple listeners attach after client hydration. In the Next.js App Router,
`BaseRipple` is a Client Component that hydrates normally inside a server-rendered
page.

### Fade-out and cleanup

Core removes the ripple when its opacity transition finishes or is canceled.
When no opacity transition runs, such as with `transition: none` or a duration of
`0s` with no delay, Core removes the span as soon as the interaction ends.

## API

```tsx
import { BaseRipple } from "@base-ripple/react";

<BaseRipple as="button" rippleOptions={{ origin: "pointer", sizeOffset: 96 }}>
  Click me
</BaseRipple>;
```

### Props

| Prop            | Type                      | Default  | Description                                           |
| --------------- | ------------------------- | -------- | ----------------------------------------------------- |
| `as`            | `ElementType`             | `button` | Underlying element to render.                         |
| `rippleOptions` | `AttachBaseRippleOptions` | `{}`     | Options passed to the core `attachBaseRipple` helper. |

All other props are passed through to the underlying element, and the `ref` is
forwarded to the rendered element.

### `rippleOptions`

| Prop         | Type                     | Default     | Description                                                                                   |
| ------------ | ------------------------ | ----------- | --------------------------------------------------------------------------------------------- |
| `origin`     | `"pointer" \| "center"`  | `pointer`   | Where the ripple ends. Use `"center"` to move from the press position toward the center.      |
| `startFrom`  | `"pointer" \| "center"`  | `pointer`   | Where the ripple begins on a pointer press.                                                   |
| `sizeOffset` | `number`                 | `0`         | Extra pixels added to the ripple diameter (can be negative), useful when adding blur or glow. |
| `fadeIn`     | `boolean`                | `false`     | Fade the ripple in as it starts expanding.                                                    |
| `attributes` | `Record<string, string>` | `undefined` | Extra attributes added to each ripple `<span>`.                                               |

## Behavior notes

Use `rippleOptions={{ startFrom: "center", origin: "center" }}` to expand in
place from the center. Keyboard activation always starts and ends at the center.

- Uses pointer and keyboard interactions (Space, Enter, NumpadEnter).
- Respects `prefers-reduced-motion` by disabling ripples and clearing existing.
- Skips ripples for disabled elements (`disabled` or `aria-disabled="true"`).
- Adds `aria-hidden="true"` to the ripple spans for accessibility.
- In Next.js App Router, pass refs and callbacks from a Client Component.

## Core package

If you need the DOM API or want to build your own wrapper, use the core package:

- `@base-ripple/core`

## Planned framework wrappers (not implemented yet)

- Preact
- Vue
- Svelte
- Solid
- Angular
- Lit
- Qwik
