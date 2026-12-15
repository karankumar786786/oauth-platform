import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

// A keyhole mark + the product name. Inherits text colour, so it works on verdigris and on frost.
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-semibold", className)}>
      <svg viewBox="0 0 20 24" className="h-5 w-auto" aria-hidden="true">
        <circle cx="10" cy="8" r="6" fill="currentColor" />
        <path d="M7 11 L5 22 H15 L13 11 Z" fill="currentColor" />
      </svg>
      {BRAND.name}
    </span>
  );
}
