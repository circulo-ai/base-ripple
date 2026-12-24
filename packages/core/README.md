# @base-ripple/core

Framework-agnostic ripple effect for DOM elements. Use this core package for
vanilla JS or to build your own wrapper. If you are using a framework, prefer
the framework-specific package (for example `@base-ripple/react`).

Demo: <https://base-ripple.vercel.app/>

## Install

```bash
npm i @base-ripple/core
```

## Quick start (vanilla)

```html
<button class="base-ripple-container">Click me</button>
```

```ts
import "@base-ripple/core/styles.css";
import { attachBaseRipple } from "@base-ripple/core";

const button = document.querySelector<HTMLButtonElement>(
  ".base-ripple-container",
);
if (!button) throw new Error("Missing button");

const dispose = attachBaseRipple(button, {
  origin: "pointer",
  sizeOffset: 96,
  attributes: { "data-ripple": "true" },
});

// later
dispose();
```

The ripple attaches listeners to the target element and global pointer events.
Call the returned `dispose` function on teardown.

## Styles

Import the default stylesheet in CSS or in your bundled JavaScript entry point.

```css
@import "@base-ripple/core/styles.css";
```

Add `.base-ripple-container` to the host element. Core adds `.base-ripple` to each
generated span and `.base-ripple-fade-in` when `fadeIn` is enabled. Use the
[default stylesheet](https://github.com/circulo-ai/base-ripple/blob/main/packages/core/src/styles.css)
as a starting point for custom styles.

## ESM and tree shaking

This package ships as ESM, so production bundlers can tree-shake unused
JavaScript exports. The stylesheet is marked as a side effect; keep its import
so the ripple styles remain in the bundle. Call the DOM API only in the browser,
after the target element exists.

### Fade-out and cleanup

Core sets the ripple's opacity to zero when the interaction ends. If an opacity
transition runs, Core removes the span when the transition finishes or is
canceled. If no opacity transition runs, Core removes the span immediately.

For immediate removal, add `instant-release` to the container and use this
override:

```css
.instant-release > .base-ripple {
  transition: none;
}
```

A duration of `0s` with no delay also gives immediate removal. To control the
ripple's starting diameter, set `--base-ripple-keyframes-from-scale` on
`.base-ripple`. A value of `0.3` starts it at 30% of its final diameter.

## API

```ts
import type { AttachBaseRippleOptions } from "@base-ripple/core";

declare function attachBaseRipple(
  container: HTMLElement,
  options?: AttachBaseRippleOptions,
): () => void;
```

### Options

| Prop         | Type                     | Default     | Description                                                                                   |
| ------------ | ------------------------ | ----------- | --------------------------------------------------------------------------------------------- |
| `origin`     | `"pointer" \| "center"`  | `pointer`   | Where the ripple ends. Use `"center"` to move from the press position toward the center.      |
| `startFrom`  | `"pointer" \| "center"`  | `pointer`   | Where the ripple begins on a pointer press.                                                   |
| `sizeOffset` | `number`                 | `0`         | Extra pixels added to the ripple diameter (can be negative), useful when adding blur or glow. |
| `fadeIn`     | `boolean`                | `false`     | Fade the ripple in as it starts expanding.                                                    |
| `attributes` | `Record<string, string>` | `undefined` | Extra attributes added to each ripple `<span>`.                                               |

## Behavior notes

Set both `startFrom: "center"` and `origin: "center"` for a ripple that expands
in place from the center. Keyboard activation always starts and ends at the
center.

- Uses pointer and keyboard interactions (Space, Enter, NumpadEnter).
- Respects `prefers-reduced-motion` by disabling ripples and clearing existing.
- Skips ripples for disabled elements (`disabled` or `aria-disabled="true"`).
- Adds `aria-hidden="true"` to the ripple spans for accessibility.
- Browser-only API; call it after the DOM is available.

## Framework packages

Use the framework-specific package when available:

- React: `@base-ripple/react`

This core package is ideal for vanilla usage or custom integrations.

## Planned framework wrappers (not implemented yet)

- Preact
- Vue
- Svelte
- Solid
- Angular
- Lit
- Qwik
