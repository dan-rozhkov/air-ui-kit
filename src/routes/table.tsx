import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Page, Section } from "@/catalog/section";
import { Badge, type BadgeTone } from "@/ui/badge";
import { Button } from "@/ui/button";
import { formatClock } from "@/ui/gantt";
import { MoreIcon } from "@/ui/icons";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/ui/menu";
import { Pager } from "@/ui/pager";
import { type Column, DataTable, type Sort, sortRows } from "@/ui/table";

export const Route = createFileRoute("/table")({ component: TablePage });

type Run = {
  id: string;
  trigger: string;
  status: "Done" | "Running" | "Failed" | "Cancelled";
  started: string;
  minutes: number;
  credits: number;
};

const tones: Record<Run["status"], BadgeTone> = {
  Done: "success",
  Running: "info",
  Failed: "error",
  Cancelled: "neutral",
};
const triggers = [
  "Pull request #482 opened",
  "Pull request #479 opened",
  "Every day at 9:00 AM",
  "Jira SHOP-311 moved",
  "Webhook",
];
const statuses: Run["status"][] = [
  "Done",
  "Done",
  "Failed",
  "Done",
  "Running",
  "Cancelled",
  "Done",
];

// 23 sample runs of the "PR review" automation, newest first.
const runs: Run[] = Array.from({ length: 23 }, (_, i) => ({
  id: `run-${230 - i}`,
  trigger: triggers[i % triggers.length] ?? "Webhook",
  status: i === 0 ? "Running" : (statuses[i % statuses.length] ?? "Done"),
  started: `Dec ${2 - Math.floor(i / 8)}, ${formatClock((18 - (i % 8)) * 60 + ((i * 7) % 60))}`,
  minutes: Math.round((((i * 37) % 11) + 1.4) * 10) / 10,
  credits: Math.round((((i * 13) % 9) * 0.3 + 0.4) * 10) / 10,
}));

/** 5.4 minutes as "5m 24s". */
function duration(minutes: number) {
  const seconds = Math.round(minutes * 60);
  return `${Math.floor(seconds / 60)}m${seconds % 60 ? ` ${seconds % 60}s` : ""}`;
}

const columns: Column<Run>[] = [
  {
    key: "id",
    header: "Run",
    cell: (r) => <span className="font-mono text-xs">#{r.id.slice(4)}</span>,
    sortValue: (r) => r.id,
    width: "5.5rem",
  },
  { key: "trigger", header: "Trigger", cell: (r) => r.trigger },
  {
    key: "status",
    header: "Status",
    cell: (r) => (
      <Badge tone={tones[r.status]} busy={r.status === "Running"}>
        {r.status}
      </Badge>
    ),
    sortValue: (r) => r.status,
    width: "7.5rem",
  },
  {
    key: "started",
    header: "Started",
    cell: (r) => <span className="text-muted">{r.started}</span>,
    sortValue: (r) => r.id,
    width: "8.5rem",
  },
  {
    key: "time",
    header: "Duration",
    cell: (r) => (r.status === "Running" ? "—" : duration(r.minutes)),
    sortValue: (r) => r.minutes,
    align: "end",
    width: "6.5rem",
  },
  {
    key: "credits",
    header: "Credits",
    cell: (r) => r.credits.toFixed(1),
    sortValue: (r) => r.credits,
    align: "end",
    width: "5.5rem",
  },
  {
    key: "actions",
    header: <span className="sr-only">Actions</span>,
    width: "3rem",
    cell: (r) => (
      <Menu>
        <MenuTrigger
          render={<Button variant="ghost" icon aria-label={`Actions for run ${r.id.slice(4)}`} />}
        >
          <MoreIcon />
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem value="open">Show full chat</MenuItem>
          <MenuItem value="pr" disabled={r.status !== "Done"}>
            Create PR
          </MenuItem>
          <MenuItem value="rerun">Rerun</MenuItem>
          <MenuItem value="copy">Copy diagnostic info</MenuItem>
        </MenuContent>
      </Menu>
    ),
  },
];

function TablePage() {
  const [sort, setSort] = useState<Sort | null>({ key: "id", direction: "desc" });
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 8;
  const sorted = sortRows(runs, columns, sort);
  const shown = sorted.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Page title="Table">
      <Section title="Runs of the PR review automation: sort by a header, select rows, page through">
        <div className="grid w-full gap-3">
          <div className="flex h-control items-center gap-2 text-sm">
            {selected.length ? (
              <>
                <span>{selected.length} selected</span>
                <Button onClick={() => setSelected([])}>Clear</Button>
                <Button>Rerun selected</Button>
              </>
            ) : (
              <span className="text-muted">{runs.length} runs this week</span>
            )}
          </div>
          <DataTable
            aria-label="Automation runs"
            columns={columns}
            rows={shown}
            rowId={(r) => r.id}
            rowLabel={(r) => `run ${r.id.slice(4)}`}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              setPage(1);
            }}
            selected={selected}
            onSelectedChange={setSelected}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted tabular-nums">
              {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, runs.length)} of {runs.length}
            </span>
            <Pager total={runs.length} pageSize={pageSize} page={page} onPageChange={setPage} />
          </div>
        </div>
      </Section>
    </Page>
  );
}
