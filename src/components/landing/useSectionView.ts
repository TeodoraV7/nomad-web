import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

/** Fires `section_view` once when the section is at least 50% visible. */
export function useSectionView<T extends HTMLElement = HTMLElement>(sectionName: string) {
  const ref = useRef<T>(null);
  const fired = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || fired.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5 && !fired.current) {
            fired.current = true;
            track("section_view", { section_name: sectionName });
            observer.disconnect();
          }
        }
      },
      { threshold: [0.5] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionName]);

  return ref;
}
