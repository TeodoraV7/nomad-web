import { cn } from "@/lib/utils";
import { track, type CtaLocation } from "@/lib/analytics";
import type { ReactNode } from "react";

interface CtaLinkProps {
  location: CtaLocation;
  label: string;
  variant?: "primary" | "ghost" | "accent";
  size?: "md" | "lg";
  className?: string;
  children?: ReactNode;
  href?: string;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold tracking-normal transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const variants = {
  primary: "bg-primary text-primary-foreground hover:bg-moss shadow-soft hover:-translate-y-0.5 hover:shadow-lift",
  accent: "bg-accent text-accent-foreground hover:brightness-105 shadow-soft hover:-translate-y-0.5 hover:shadow-lift",
  ghost: "border border-foreground/20 bg-card/50 text-foreground hover:border-moss hover:bg-card",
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
