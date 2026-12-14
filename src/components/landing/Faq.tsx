import { useRef } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { track } from "@/lib/analytics";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

export function Faq() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("faq");
  const opened = useRef<Set<string>>(new Set());

  return (
    <section ref={ref} id="faq" className="bg-background">
      <div className="container-nomad grid gap-10 py-20 lg:grid-cols-[1fr_1.5fr] lg:py-28">
        <div>
          <p className="eyebrow mb-4">{t.faq.eyebrow}</p>
          <h2 className="display-lg">{t.faq.title}</h2>
        </div>
        <Accordion
          type="single"
          collapsible
          onValueChange={(value) => {
            if (value && !opened.current.has(value)) {
              opened.current.add(value);
              track("faq_open", { question_id: value });
            }
          }}
        >
          {t.faq.items.map((item) => (
            <AccordionItem
              key={item.id}
              value={item.id}
              className="mb-3 rounded-lg border border-tan bg-card px-5"
            >
              <AccordionTrigger className="py-5 text-left text-lg font-bold hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-6 text-[1.0625rem] leading-relaxed md:text-lg text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
