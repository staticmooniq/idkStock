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
        {translucent ? (
          <div
            className={cn("absolute inset-0", reduceMotion ? "opacity-[0.38]" : "opacity-50")}
          >
            <div
              className="absolute inset-0 blur-2xl"
              style={{
                background:
                  "radial-gradient(90% 70% at 50% 100%, rgba(255,0,128,0.28), rgba(121,40,202,0.12) 48%, transparent 62%)",
              }}
            />
            <div
              className="absolute inset-0 opacity-70 blur-xl dark:opacity-50"
              style={{
                background:
                  "radial-gradient(70% 55% at 30% 0%, rgba(0,212,255,0.22), rgba(0,112,243,0.08) 45%, transparent 58%)",
              }}
            />
          </div>
        ) : null}
        <motion.div
          animate={{
            opacity: translucent ? 0.72 : 0.5,
          }}
          className="absolute inset-x-0 bottom-0 h-1/2"
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          <motion.div
            animate={{ left: ["-5%", "75%", "-5%"] }}
            className="-bottom-4 absolute h-14 w-44 blur-xl"
            style={{
              background: "linear-gradient(90deg, #ff0080, #7928ca, #00d4ff, #0070f3)",
            }}
            transition={{
              duration: reduceMotion ? 0.01 : 6,
              ease: "easeInOut",
              repeat: reduceMotion ? 0 : Number.POSITIVE_INFINITY,
            }}
          />
          <motion.div
            animate={{ left: ["65%", "10%", "65%"] }}
            className="-bottom-3 absolute h-11 w-36 blur-lg"
            style={{
              background: "linear-gradient(90deg, #ff4d4d, #f9cb28, #ff0080)",
            }}
            transition={{
              duration: reduceMotion ? 0.01 : 5,
              ease: "easeInOut",
              repeat: reduceMotion ? 0 : Number.POSITIVE_INFINITY,
            }}
          />
        </motion.div>
      </div>

      <div
        className={cn(
          "relative z-1 border border-border-strong/80 outline-none",
          "shadow-[0_1px_2px_rgba(0,0,0,0.28),0_6px_22px_rgba(0,0,0,0.32)]",
          "before:pointer-events-none before:absolute before:inset-0 before:z-0 before:rounded-[10px] before:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] before:content-['']",
          "transition-[border-color,box-shadow] duration-200 ease-out",
          "focus-within:border-accent/80 focus-within:ring-2 focus-within:ring-accent/25",
          invalid &&
            "border-loss/90 focus-within:border-loss focus-within:ring-loss/25",
          RIM_RADIUS,
          translucent && "backdrop-blur-xl backdrop-saturate-150",
          innerClassName
        )}
        style={{
          background: translucent
            ? "linear-gradient(to bottom, rgba(20, 23, 29, 0.78) 0%, rgba(16, 19, 24, 0.68) 100%)"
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
