import { useId, useState } from "react";
import { Button } from "./button";
import { cn, focusRing } from "./cn";
import { LockIcon, PlusIcon, TrashIcon } from "./icons";
import { Input } from "./input";
import { PasswordInput } from "./password";

export type KeyValueRow = { key: string; value: string; secret?: boolean };

type KeyValueEditorProps = {
  "aria-label": string;
  defaultValue?: KeyValueRow[];
  onValueChange?: (rows: KeyValueRow[]) => void;
  /** Column titles: Name and Value by default. */
  keyLabel?: string;
  valueLabel?: string;
  addLabel?: string;
  className?: string;
};

type Row = KeyValueRow & { id: number };

// IntelliJ's Environment Variables table, as a form: name, value, a lock that
// hides the value as a secret, and a remove button. A repeated name is an error under
// each row that has it.
export function KeyValueEditor({
  "aria-label": label,
  defaultValue = [],
  onValueChange,
  keyLabel = "Name",
  valueLabel = "Value",
  addLabel = "Add variable",
  className,
}: KeyValueEditorProps) {
  const [rows, setRows] = useState<Row[]>(() => defaultValue.map((row, id) => ({ ...row, id })));
  const [nextId, setNextId] = useState(defaultValue.length);
  const errorId = useId();

  const update = (next: Row[]) => {
    setRows(next);
    onValueChange?.(next.map(({ key, value, secret }) => ({ key, value, secret })));
  };
  const change = (id: number, patch: Partial<KeyValueRow>) =>
    update(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const counts = new Map<string, number>();
  for (const row of rows) if (row.key) counts.set(row.key, (counts.get(row.key) ?? 0) + 1);

  return (
    <fieldset className={cn("grid min-w-0 gap-2", className)}>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-x-2 gap-y-1.5">
        <span className="text-xs text-muted">{keyLabel}</span>
        <span className="text-xs text-muted">{valueLabel}</span>
        <span />
        {rows.map((row, index) => {
          const n = index + 1;
          const invalid = (counts.get(row.key) ?? 0) > 1;
          return (
            <div key={row.id} className="col-span-3 grid grid-cols-subgrid items-center">
              <Input
                aria-label={`${keyLabel}, row ${n}`}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? `${errorId}-${row.id}` : undefined}
                value={row.key}
                spellCheck={false}
                onValueChange={(key: string) =>
                  change(row.id, { key: key.toUpperCase().replace(/[^A-Z0-9_]/g, "_") })
                }
                className="font-mono"
              />
              {row.secret ? (
                <PasswordInput
                  aria-label={`${valueLabel}, row ${n}`}
                  value={row.value}
                  onValueChange={(value: string) => change(row.id, { value })}
                />
              ) : (
                <Input
                  aria-label={`${valueLabel}, row ${n}`}
                  value={row.value}
                  spellCheck={false}
                  onValueChange={(value: string) => change(row.id, { value })}
                  className="font-mono"
                />
              )}
              <div className="flex items-center">
                <button
                  type="button"
                  aria-label={`Secret, row ${n}`}
                  aria-pressed={!!row.secret}
                  title={row.secret ? "Stored as a secret" : "Store as a secret"}
                  onClick={() => change(row.id, { secret: !row.secret })}
                  className={cn(
                    "grid size-control place-items-center rounded-md text-muted hover:bg-hover hover:text-fg aria-pressed:text-fg aria-pressed:bg-pressed",
                    focusRing,
                  )}
                >
                  <LockIcon />
                </button>
                <button
                  type="button"
                  aria-label={`Remove row ${n}`}
                  onClick={() => update(rows.filter((r) => r.id !== row.id))}
                  className={cn(
                    "grid size-control place-items-center rounded-md text-muted hover:bg-hover hover:text-fg",
                    focusRing,
                  )}
                >
                  <TrashIcon />
                </button>
              </div>
              {invalid ? (
                <p
                  id={`${errorId}-${row.id}`}
                  className="col-span-3 mt-1 mb-1 truncate text-xs text-error"
                >
                  Duplicate name: {row.key}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <div>
        <Button
          variant="ghost"
          className="-ml-1.5 gap-1.5 px-1.5 text-link"
          onClick={() => {
            update([...rows, { id: nextId, key: "", value: "" }]);
            setNextId(nextId + 1);
          }}
        >
          <PlusIcon />
          {addLabel}
        </Button>
      </div>
    </fieldset>
  );
}
