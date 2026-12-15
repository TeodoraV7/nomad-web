import type { CSSProperties } from "react";
import { PRODUCT_IMAGES, type FeatureImageKey, type ImageCallout } from "@/config/site";
import { cn } from "@/lib/utils";
import { ProductImage } from "./ProductImage";
import { PrototypeNote } from "./PrototypeNote";
import { useLanding } from "./LandingContext";

interface AnnotatedPhotoProps {
  image: FeatureImageKey;
  callouts: readonly ImageCallout[];
  className?: string;
}

/**
 * A product photo with its features written on it: a dot on the feature, a thin line and a label
 * at the edge of the photo (a pill on one line, a rounded box when it wraps). The tile's aspect
 * ratio is the `--ta` custom property, set per breakpoint by the parent (e.g.
 * `[--ta:0.8] sm:[--ta:1]`). The photo is cropped to it (object-cover, centred) and the dots move
 * with the crop, so they stay on the feature.
 */
export function AnnotatedPhoto({ image, callouts, className }: AnnotatedPhotoProps) {
  const { t } = useLanding();
  const { w, h } = PRODUCT_IMAGES[image];
  return (
    <figure
      className={cn("relative aspect-(--ta) overflow-hidden rounded-lg shadow-soft", className)}
      style={{ "--ia": w / h } as CSSProperties}
    >
      <ProductImage
        image={image}
        alt={t.solution.imageAlts[image]}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <ul>
        {callouts.map(({ label, at }) => {
          const text = (
            <span className="min-w-0 rounded-[0.875rem] bg-card px-3 py-1 text-xs font-bold leading-snug text-foreground shadow-soft text-balance">
              {t.solution.callouts[label]}
            </span>
          );
          if (!at) {
            return (
              <li key={label} className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)]">
                {text}
              </li>
            );
          }
          // Where the spot lands in the cropped tile: object-cover scales the photo up along one
          // axis, so the offset from the centre grows by the ratio of the two aspect ratios.
          const x = `(50% + (${at.x}% - 50%) * max(1, var(--ia) / var(--ta)))`;
          const y = `calc(50% + (${at.y}% - 50%) * max(1, var(--ta) / var(--ia)))`;
          const span: CSSProperties =
            at.side === "right"
              ? { left: `calc(${x} - 0.375rem)`, right: "0.5rem" }
              : { right: `calc(100% - ${x} - 0.375rem)`, left: "0.5rem" };
          return (
            <li
              key={label}
              className={cn(
                "absolute flex -translate-y-1/2 items-center",
                at.side === "left" && "flex-row-reverse",
              )}
              style={{ top: y, ...span }}
            >
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-full bg-card ring-4 ring-card/40"
              />
              <span aria-hidden className="h-px min-w-3 flex-1 bg-card" />
              {text}
            </li>
          );
        })}
      </ul>
      <PrototypeNote />
    </figure>
  );
}
