import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

/**
 * Fires `section_view` once when at least half of the section is visible, or, for a section
 * taller than the screen, when it fills at least half of the screen.
 */
export function useSectionView<T extends HTMLElement = HTMLElement>(sectionName: string) {
  const ref = useRef<T>(null);
  const fired = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || fired.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const screen = entry.rootBounds?.height ?? window.innerHeight;
          const needed = Math.min(entry.boundingClientRect.height, screen) * 0.5;
          if (entry.isIntersecting && entry.intersectionRect.height >= needed && !fired.current) {
            fired.current = true;
            track("section_view", { section_name: sectionName });
            observer.disconnect();
          }
        }
      },
      { threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionName]);

  return ref;
}
