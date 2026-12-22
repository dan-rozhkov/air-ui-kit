import type { ReactNode } from "react";
import { Checkbox } from "./checkbox";
import { cn, focusRing } from "./cn";
import { ChevronDownIcon, ChevronUpIcon } from "./icons";

export type Column<T> = {
  key: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  /** Value to sort by; the column is sortable when present. */
  sortValue?: (row: T) => string | number;
  align?: "start" | "end";
  /** A CSS width, like "8rem"; the rest share what's left. */
  width?: string;
};

export type Sort = { key: string; direction: "asc" | "desc" };

type DataTableProps<T> = {
  "aria-label": string;
  columns: Column<T>[];
  rows: T[];
  rowId: (row: T) => string;
  sort?: Sort | null;
  onSortChange?: (sort: Sort) => void;
  /** Row selection with checkboxes. */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** A label for each row's checkbox, like the run's name. */
  rowLabel?: (row: T) => string;
  /** The row whose details show elsewhere, like in a side panel: it keeps the selection fill. */
  current?: string | null;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  striped?: boolean;
  className?: string;
};

/** Sorts rows by a column, for tables that sort on the client. */
export function sortRows<T>(rows: T[], columns: Column<T>[], sort: Sort | null | undefined) {
  const column = columns.find((c) => c.key === sort?.key);
  if (!sort || !column?.sortValue) return rows;
  const by = column.sortValue;
  const dir = sort.direction === "asc" ? 1 : -1;
  return rows.toSorted((a, b) => {
    const x = by(a);
    const y = by(b);
    return (x < y ? -1 : x > y ? 1 : 0) * dir;
  });
}

// Int UI table (JBTable): 13px rows a little taller than lists, a header with a
// bottom rule, optional stripes, sort arrows on sortable headers. On a card its lines take
// the popup border: the separator is the card's own grey there.
export function DataTable<T>({
  "aria-label": label,
  columns,
  rows,
  rowId,
  sort,
  onSortChange,
  selected,
  onSelectedChange,
  rowLabel,
  current,
  empty = "Nothing here yet",
  striped,
  className,
}: DataTableProps<T>) {
  const selectable = !!onSelectedChange;
  const chosen = new Set(selected ?? []);
  const ids = rows.map(rowId);
  const all = ids.length > 0 && ids.every((id) => chosen.has(id));
  const some = ids.some((id) => chosen.has(id));

  return (
    <div
      className={cn(
        "relative overflow-x-auto rounded-md border border-separator in-[.bg-card]:border-popup-border",
        className,
      )}
    >
      <table aria-label={label} className="w-full border-collapse text-sm">
        <colgroup>
          {selectable ? <col className="w-10" /> : null}
          {columns.map((c) => (
            <col key={c.key} style={c.width ? { width: c.width } : undefined} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-separator text-left in-[.bg-card]:border-popup-border">
            {selectable ? (
              <th className="h-row pl-3">
                <Checkbox
                  aria-label="Select all rows"
                  checked={all ? true : some ? "indeterminate" : false}
                  onCheckedChange={(checked) => onSelectedChange?.(checked ? ids : [])}
                />
              </th>
            ) : null}
            {columns.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={
                    active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined
                  }
                  className={cn(
                    "h-row px-3 text-xs font-medium whitespace-nowrap text-muted",
                    c.align === "end" && "text-right",
                  )}
                >
                  {c.sortValue && onSortChange ? (
                    <button
                      type="button"
                      onClick={() =>
                        onSortChange({
                          key: c.key,
                          direction: active && sort.direction === "asc" ? "desc" : "asc",
                        })
                      }
                      className={cn(
                        "-mx-1 inline-flex h-6 min-w-6 items-center gap-0.5 rounded-sm px-1 align-top hover:text-fg",
                        active && "text-fg",
                        c.align === "end" && "flex-row-reverse",
                        focusRing,
                      )}
                    >
                      {c.header}
                      {active && sort.direction === "desc" ? (
                        <ChevronDownIcon className="size-3.5" />
                      ) : (
                        <ChevronUpIcon className={cn("size-3.5", !active && "opacity-0")} />
                      )}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (selectable ? 1 : 0)}
                className="px-3 py-8 text-center text-muted"
              >
                {empty}
              </td>
            </tr>
          ) : (
            rows.map((row) => {
              const id = rowId(row);
              const isChosen = chosen.has(id);
              return (
                <tr
                  key={id}
                  aria-selected={selectable ? isChosen : undefined}
                  aria-current={id === current || undefined}
                  className={cn(
                    "border-b border-separator last:border-b-0 hover:bg-hover in-[.bg-card]:border-popup-border",
                    striped && "even:bg-table-stripe",
                    (isChosen || id === current) &&
                      "bg-selection-inactive hover:bg-selection-inactive",
                  )}
                >
                  {selectable ? (
                    <td className="pl-3">
                      <Checkbox
                        aria-label={`Select ${rowLabel ? rowLabel(row) : id}`}
                        checked={isChosen}
                        onCheckedChange={(checked) =>
                          onSelectedChange?.(
                            checked ? [...chosen, id] : [...chosen].filter((x) => x !== id),
                          )
                        }
                      />
                    </td>
                  ) : null}
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        "h-[calc(var(--spacing-row)+12px)] px-3 whitespace-nowrap",
                        c.align === "end" && "text-right tabular-nums",
                      )}
                    >
                      {c.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
