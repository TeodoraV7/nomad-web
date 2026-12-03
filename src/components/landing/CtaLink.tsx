import { cn } from "@/lib/utils";
import { track, type CtaLocation } from "@/lib/analytics";
import type { ReactNode } from "react";

interface CtaLinkProps {
  location: CtaLocation;
  label: string;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  className?: string;
  children?: ReactNode;
  href?: string;
}

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const variants = {
  /* Every "Join the waitlist" CTA: copper pill, white text, terracotta on hover. */
  primary:
    "bg-copper text-white shadow-soft hover:bg-terracotta active:bg-terracotta hover:-translate-y-0.5 hover:shadow-lift",
  secondary: "border-[1.5px] border-ink bg-transparent text-foreground hover:bg-sand",
};
const sizes = { md: "h-11 px-6 text-sm", lg: "h-14 px-8 text-base" };

export function CtaLink({
  location,
  label,
  variant = "primary",
  size = "md",
  className,
  children,
  href = "#waitlist",
}: CtaLinkProps) {
  return (
    <a
      href={href}
      onClick={() => track("cta_click", { cta_location: location, cta_text: label })}
      className={cn(base, variants[variant], sizes[size], className)}
    >
      {children ?? label}
    </a>
  );
}
