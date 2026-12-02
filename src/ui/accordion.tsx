import {
  Accordion as SdkAccordion,
  AccordionHeader,
  AccordionItem as SdkAccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import type { ReactNode } from "react";
import { cn, focusRing } from "./cn";
import { ChevronRightIcon } from "./icons";

type AccordionProps = {
  children: ReactNode;
  defaultValue?: string[];
  /** Several sections open at once, as in a long settings form. */
  multiple?: boolean;
  className?: string;
};

export function Accordion({ className, ...props }: AccordionProps) {
  return <SdkAccordion className={cn("grid divide-y divide-separator", className)} {...props} />;
}

type AccordionItemProps = {
  value: string;
  title: ReactNode;
  /** Muted text after the title, like a count or a summary of what's set. */
  hint?: ReactNode;
  children: ReactNode;
  disabled?: boolean;
};

// Collapsible form section: 13px semibold title, chevron that turns, panel that slides.
export function AccordionItem({ value, title, hint, children, disabled }: AccordionItemProps) {
  return (
    <SdkAccordionItem value={value} disabled={disabled}>
      <AccordionHeader className="flex">
        <AccordionTrigger
          className={cn(
            "group flex min-w-0 flex-1 items-center gap-1 rounded-sm py-2 text-left text-sm font-semibold",
            "data-disabled:text-disabled",
            focusRing,
          )}
        >
          <ChevronRightIcon className="shrink-0 text-muted transition-transform duration-150 group-data-open:rotate-90 motion-reduce:transition-none" />
          <span className="truncate">{title}</span>
          {hint ? (
            <span className="ml-auto truncate pl-3 text-xs font-normal text-muted">{hint}</span>
          ) : null}
        </AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-150 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none">
        <div className="grid gap-3 pt-1 pb-4 pl-5">{children}</div>
      </AccordionPanel>
    </SdkAccordionItem>
  );
}
