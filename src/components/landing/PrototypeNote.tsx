import { cn } from "@/lib/utils";
import { useLanding } from "./LandingContext";

/** Label on every product photo: the carrier shown is a prototype, not the final design. */
export function PrototypeNote({ className }: { className?: string }) {
  const { t } = useLanding();
  return (
    <span
      className={cn(
        "absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-full bg-card px-3 py-1 text-xs font-semibold leading-snug text-foreground shadow-soft",
        className,
      )}
    >
      {t.images.prototypeNote}
    </span>
  );
}
