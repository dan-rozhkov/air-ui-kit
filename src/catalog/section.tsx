import type { ReactNode } from "react";
import { DisplayText } from "@/ui/display-text";

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-4">
      <h1 className="text-lg font-semibold">
        <DisplayText>{title}</DisplayText>
      </h1>
      {children}
    </div>
  );
}

export function Section({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 rounded-lg border border-separator bg-panel">
      <h2 className="border-b border-separator px-pad py-2 text-xs font-medium text-muted">
        {title}
      </h2>
      <div className="flex flex-wrap items-center gap-3 p-pad">{children}</div>
    </section>
  );
}
