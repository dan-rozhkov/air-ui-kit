import {
  Tree as SdkTree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from "@ui-sdk/react/tree";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { ChevronRightIcon } from "./icons";

export type TreeNode = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Muted text after the label, like a branch name or a count. */
  hint?: ReactNode;
  children?: TreeNode[];
};

type TreeProps = {
  items: TreeNode[];
  "aria-label": string;
  defaultExpanded?: string[];
  defaultValue?: string;
  /** The selected item, for a tree that follows outside state. */
  value?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Off: a press on a branch selects it and leaves it open. */
  expandOnPress?: boolean;
  /** Runs on a press or Enter, like opening a file. */
  onAction?: (value: string) => void;
  className?: string;
};

// Tree.rowHeight 24, 4px inset rows. A selected row is blue while the tree has
// focus and grey when it doesn't, like List.selectionInactiveBackground.
export function Tree({ items, className, ...props }: TreeProps) {
  return (
    <SdkTree className={cn("group/tree grid gap-px text-sm outline-none", className)} {...props}>
      <Rows items={items} />
    </SdkTree>
  );
}

function Rows({ items }: { items: TreeNode[] }) {
  return items.map((item) => (
    <TreeItem
      key={item.value}
      value={item.value}
      label={item.label}
      className="outline-none focus-visible:*:data-[slot=tree-label]:outline-1 focus-visible:*:data-[slot=tree-label]:-outline-offset-1 focus-visible:*:data-[slot=tree-label]:outline-focus"
    >
      <TreeItemLabel
        className={cn(
          "flex h-row cursor-default items-center gap-1 rounded-sm pr-2 select-none",
          "pl-[calc((var(--tree-level)-1)*1.25rem+0.25rem)] hover:bg-hover",
          "data-selected:bg-selection-inactive group-focus-within/tree:data-selected:bg-selection",
          "data-disabled:text-disabled [&_svg]:shrink-0",
        )}
      >
        {item.children ? (
          <TreeItemIndicator className="flex text-muted data-expanded:rotate-90">
            <ChevronRightIcon />
          </TreeItemIndicator>
        ) : (
          <span className="w-4" />
        )}
        {item.icon ? <span className="flex text-muted">{item.icon}</span> : null}
        <span className="truncate">{item.label}</span>
        {item.hint ? <span className="truncate text-muted">{item.hint}</span> : null}
      </TreeItemLabel>
      {item.children ? (
        <TreeGroup className="grid gap-px">
          <Rows items={item.children} />
        </TreeGroup>
      ) : null}
    </TreeItem>
  ));
}
