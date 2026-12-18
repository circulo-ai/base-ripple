import { BaseRipple } from "@base-ripple/react";
import type { ComponentProps } from "react";

export default function Home() {
  return (
    <main className="grid min-h-dvh auto-rows-fr grid-cols-2 gap-1 p-1 sm:grid-cols-4">
      <article className="col-span-full flex flex-col items-center justify-evenly gap-4 p-3">
        <h1 className="text-center text-xl font-medium text-balance">
          Base Ripple Demo
        </h1>
        <p className="text-center text-lg text-balance text-black/50">
          Framework-agnostic, customizable, high-performance ripple interaction.
        </p>
        <a
          className="text-center text-balance text-blue-500 underline"
          href="https://github.com/circulo-ai/base-ripple"
          target="_blank"
          rel="noopener"
        >
          Go to Repo
        </a>
      </article>
      <BaseRippleExample
        title="Clean Start"
        description="Default behavior with pointer + keyboard, and motion awareness."
      />
      <BaseRippleExample
        title="30% Start"
        description="Each ripple fades in as it expands."
        className="[&>.base-ripple]:[--base-ripple-keyframes-from-scale:0.3]"
        rippleOptions={{ fadeIn: true }}
      />
      <BaseRippleExample
        title="Center Offset"
        description="Center origin with a negative size offset for a tighter ring."
        rippleOptions={{ origin: "center", sizeOffset: -64 }}
      />
      <BaseRippleExample
        title="Soft Blur"
        description="Heavy blur plus extra size to keep the glow from clipping."
        className="[&>.base-ripple]:blur-3xl"
        rippleOptions={{ sizeOffset: 64 * 5 }}
      />
      <BaseRippleExample
        title="Center Blur"
        description="Center origin with a blurred ripple that expands smoothly."
        className="[&>.base-ripple]:blur-3xl"
        rippleOptions={{ origin: "center" }}
      />
      <BaseRippleExample
        title="Slow Trail"
        description="Longer duration and custom data attributes on each span."
        className="[&>.base-ripple]:duration-[2s] [&>.base-ripple]:[animation-duration:2s]"
        rippleOptions={{ attributes: { "data-custom": "base-ripple" } }}
      />
      <BaseRippleExample
        title="Sharp Timing"
        description="Custom cubic-bezier easing makes the ripple feel snappier."
        className="[&>.base-ripple]:ease-[cubic-bezier(0,1,1,0)] [&>.base-ripple]:[animation-timing-function:cubic-bezier(0,1,1,0)]"
      />
      <BaseRippleExample
        title="Square Ripple"
        description="No border radius gives a crisp, squared ripple edge."
        className="[&>.base-ripple]:rounded-none"
      />
      <BaseRippleExample
        title="Color Pop"
        description="Bold red ink for contrast while keeping the same behavior."
        className="[&>.base-ripple]:bg-[rgba(59,130,246,.5)]"
      />
      <BaseRippleExample>
        <BaseRippleExample
          title="Nested"
          className="border border-white"
          tabIndex={0}
          as="div"
        />
      </BaseRippleExample>
      <BaseRippleExample
        title="Light Mode"
        description="Light surface with darker ripple for a softer contrast."
        className="bg-gray-500 [&>.base-ripple]:bg-[rgba(0,0,0,.15)]"
      />
      <BaseRippleExample
        title="View Source"
        description="This one gets rendered as an anchor element and is linked to the demo page code in GitHub."
        as="a"
        href="https://github.com/circulo-ai/base-ripple/blob/main/apps/site/src/app/page.tsx"
        target="_blank"
      />
    </main>
  );
}

type BaseRippleExampleProps = { description?: string } & (
  | ComponentProps<typeof BaseRipple<"button">>
  | (ComponentProps<typeof BaseRipple<"div">> & { as: "div" })
  | (ComponentProps<typeof BaseRipple<"a">> & { as: "a" })
);

function BaseRippleExample({
  title,
  description,
  children,
  className = "",
  ...restProps
}: BaseRippleExampleProps) {
  return (
    <BaseRipple
      className={(
        "flex flex-col items-center justify-center bg-black p-3 text-white select-none [&>.base-ripple]:bg-white/15 " +
        className
      ).trim()}
      {...restProps}
    >
      {title && (
        <h2 className="text-center text-lg font-medium text-balance">
          {title}
        </h2>
      )}
      {description && (
        <p className="text-center text-balance text-white/50">{description}</p>
      )}
      {children}
    </BaseRipple>
  );
}
