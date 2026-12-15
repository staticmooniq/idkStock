"use client";

/**
 * Single-line and multiline text controls with frosted + gradient-rim polish.
 */
import { forwardRef, useId, type ComponentProps, type ReactNode } from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

const RIM_RADIUS = "rounded-[11px]";
const CONTENT_RADIUS = "rounded-[10px]";

interface ShellProps {
  children: ReactNode;
  className?: string;
  translucent?: boolean;
  invalid?: boolean;
  innerClassName?: string;
}

function AnimatedControlShell({
  children,
  className,
  innerClassName,
  translucent = true,
  invalid,
}: ShellProps) {
  const reduceMotion = useReducedMotion() ?? false;

  return (
    <div
      className={cn("relative isolate w-full max-w-full rounded-xl p-px", className)}
      data-slot="halo-input-shell"
    >
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[11px]">
        <motion.div
          animate={{ left: ["-20%", "70%", "-20%"] }}
          className="-bottom-3 absolute h-8 w-36 rounded-full opacity-55 blur-lg"
          style={{
            background: "var(--accent-primary)",
          }}
          transition={{
            duration: reduceMotion ? 0.01 : 5,
            ease: "easeInOut",
            repeat: reduceMotion ? 0 : Number.POSITIVE_INFINITY,
          }}
        />
      </div>

      <div
        className={cn(
          "relative z-1 border border-border-subtle outline-none",
          "transition-[border-color,box-shadow] duration-200 ease-out",
          "focus-within:border-accent/70 focus-within:shadow-[0_0_0_3px_rgba(34,197,94,0.14)]",
          invalid &&
            "border-loss/90 focus-within:border-loss focus-within:shadow-[0_0_0_3px_rgba(239,68,68,0.14)]",
          RIM_RADIUS,
          translucent && "backdrop-blur-xl",
          innerClassName
        )}
        style={{
          background: translucent
            ? "rgba(18, 21, 27, 0.9)"
            : "var(--bg-surface)",
        }}
      >
        <div className="relative z-1">{children}</div>
      </div>
    </div>
  );
}

const inputInnerClassName = cn(
  "min-h-0 w-full min-w-0 flex-1 border-0 bg-transparent px-0 py-0 text-base shadow-none outline-none md:text-sm",
  "text-text-primary placeholder:text-text-muted",
  "transition-[color,opacity] duration-200 ease-out",
  "focus-visible:ring-0",
  "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
  "aria-invalid:ring-0"
);

export type HaloInputProps = Omit<ComponentProps<typeof InputPrimitive>, "size"> & {
  translucent?: boolean;
  invalid?: boolean;
  leadingSlot?: ReactNode;
  trailingSlot?: ReactNode;
  shellClassName?: string;
  innerRowClassName?: string;
};

export const HaloInput = forwardRef<HTMLInputElement, HaloInputProps>(
  function HaloInput(
    {
      className,
      translucent = true,
      invalid,
      leadingSlot,
      trailingSlot,
      shellClassName,
      innerRowClassName,
      id: idProp,
      "aria-invalid": ariaInvalid,
      ...inputProps
    },
    ref
  ) {
    const uid = useId();
    const id = idProp ?? uid;
    const isInvalid =
      Boolean(invalid) || ariaInvalid === true || ariaInvalid === "true";
    const invalidFlag = isInvalid || undefined;

    return (
      <AnimatedControlShell
        className={shellClassName}
        invalid={isInvalid}
        translucent={translucent}
      >
        <div
          className={cn(
            "flex min-h-11 w-full items-center gap-2 px-3.5 py-2",
            CONTENT_RADIUS,
            innerRowClassName
          )}
        >
          {leadingSlot ? (
            <span className="flex shrink-0 items-center text-text-muted [&_svg]:size-4">
              {leadingSlot}
            </span>
          ) : null}
          <InputPrimitive
            aria-invalid={invalidFlag}
            className={cn(inputInnerClassName, className)}
            id={id}
            ref={ref}
            {...inputProps}
          />
          {trailingSlot ? (
            <span className="flex shrink-0 items-center text-text-muted [&_svg]:size-4">
              {trailingSlot}
            </span>
          ) : null}
        </div>
      </AnimatedControlShell>
    );
  }
);

export type HaloTextareaProps = Omit<ComponentProps<"textarea">, "size"> & {
  translucent?: boolean;
  invalid?: boolean;
  shellClassName?: string;
  innerClassName?: string;
};

export const HaloTextarea = forwardRef<HTMLTextAreaElement, HaloTextareaProps>(
  function HaloTextarea(
    {
      className,
      translucent = true,
      invalid,
      shellClassName,
      innerClassName,
      id: idProp,
      rows = 4,
      "aria-invalid": ariaInvalid,
      ...textareaProps
    },
    ref
  ) {
    const uid = useId();
    const id = idProp ?? uid;
    const isInvalid =
      Boolean(invalid) || ariaInvalid === true || ariaInvalid === "true";
    const invalidFlag = isInvalid || undefined;

    return (
      <AnimatedControlShell
        className={shellClassName}
        innerClassName={innerClassName}
        invalid={isInvalid}
        translucent={translucent}
      >
        <div className={cn("px-3.5 py-2", CONTENT_RADIUS)}>
          <textarea
            aria-invalid={invalidFlag}
            className={cn(
              inputInnerClassName,
              "field-sizing-content min-h-[5.5rem] resize-y",
              "focus-visible:ring-0",
              className
            )}
            data-slot="animated-textarea"
            id={id}
            ref={ref}
            rows={rows}
            {...textareaProps}
          />
        </div>
      </AnimatedControlShell>
    );
  }
);

HaloInput.displayName = "HaloInput";
HaloTextarea.displayName = "HaloTextarea";
