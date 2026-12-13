import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center font-sans text-xs text-text-muted",
        className
      )}
    >
      <span>{BRAND.disclaimer}</span>
    </p>
  );
}
