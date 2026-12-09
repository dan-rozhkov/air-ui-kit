import { useState } from "react";
import {
  type ChangedFile,
  ChangesList,
  type DiffHunk,
  type DiffNote,
  DiffView,
  diffLanguage,
} from "@/ui/diff";
import { FileIcon, FolderIcon } from "@/ui/icons";
import { SegmentedControl } from "@/ui/segmented";
import { Tree, type TreeNode } from "@/ui/tree";

// A task's changes, as the Changes tool shows them in the agent chat: the totals and
// the diff mode on top, the changed files, then the diff of the open file. The pull
// request screen shows the same panel with the files as a folder tree in a left column.

/** Added and removed line counts, in the diff colours. */
export function Counts({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="flex shrink-0 gap-1.5 tabular-nums">
      {added ? <span className="text-diff-added">+{added}</span> : null}
      {removed ? <span className="text-diff-removed">−{removed}</span> : null}
    </span>
  );
}

type Folder = { folders: Map<string, Folder>; files: ChangedFile[] };

/** Files grouped by folder, folders first; a folder with one folder in it joins it on one row. */
function fileTree(files: ChangedFile[]): TreeNode[] {
  const top: Folder = { folders: new Map(), files: [] };
  for (const file of files) {
    let folder = top;
    for (const part of file.path.split("/").slice(0, -1)) {
      let next = folder.folders.get(part);
      if (!next) {
        next = { folders: new Map(), files: [] };
        folder.folders.set(part, next);
      }
      folder = next;
    }
    folder.files.push(file);
  }
  const nodes = (folder: Folder, prefix: string): TreeNode[] => [
    ...[...folder.folders].map(([name, sub]): TreeNode => {
      let label = name;
      let path = `${prefix}${name}/`;
      while (sub.files.length === 0 && sub.folders.size === 1) {
        const [inner, innerSub] = [...sub.folders][0]!;
        label = `${label}/${inner}`;
        path = `${path}${inner}/`;
        sub = innerSub;
      }
      return { value: path, label, icon: <FolderIcon />, children: nodes(sub, path) };
    }),
    ...folder.files.map((file): TreeNode => ({
      value: file.path,
      label: file.path.slice(file.path.lastIndexOf("/") + 1),
      icon: <FileIcon />,
      hint: <Counts added={file.added} removed={file.removed} />,
    })),
  ];
  return nodes(top, "");
}

function folderValues(nodes: TreeNode[]): string[] {
  return nodes.flatMap((n) => (n.children ? [n.value, ...folderValues(n.children)] : []));
}

export function ChangesPanel({
  files,
  diffs,
  defaultFile,
  notes,
  tree = false,
}: {
  files: ChangedFile[];
  diffs: Record<string, DiffHunk[]>;
  defaultFile: string;
  /** Review notes already on a file's lines, by path. */
  notes?: Record<string, DiffNote[]>;
  /** Show the files as a folder tree instead of a flat list. */
  tree?: boolean;
}) {
  const [file, setFile] = useState(defaultFile);
  const [mode, setMode] = useState<"unified" | "split">("unified");
  const totals = files.reduce(
    (sum, f) => ({ added: sum.added + f.added, removed: sum.removed + f.removed }),
    { added: 0, removed: 0 },
  );
  const items = tree ? fileTree(files) : [];
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-pad pb-2 text-sm">
        <span>{files.length} files changed</span>
        <Counts {...totals} />
        <SegmentedControl
          aria-label="Diff view"
          value={mode}
          onValueChange={(v) => setMode(v as "unified" | "split")}
          options={[
            { value: "unified", label: "Unified" },
            { value: "split", label: "Side-by-side" },
          ]}
          className="ml-auto"
        />
      </div>
      {tree ? (
        // Two columns, as in Code review: the tree at its 320px width, the open file's diff beside it.
        <div className="flex min-h-0 flex-1 border-t border-separator">
          <div className="w-[320px] shrink-0 overflow-auto border-r border-separator px-[calc(var(--spacing-pad)-4px)] py-1.5">
            <Tree
              aria-label="Changed files"
              items={items}
              defaultExpanded={folderValues(items)}
              defaultValue={defaultFile}
              onAction={(value) => {
                if (!value.endsWith("/")) setFile(value);
              }}
            />
          </div>
          <div className="min-h-0 min-w-0 flex-1 overflow-auto">
            <DiffView
              key={file}
              path={file}
              hunks={diffs[file] ?? []}
              mode={mode}
              language={diffLanguage(file)}
              defaultNotes={notes?.[file] ?? []}
              className="rounded-none border-0"
            />
          </div>
        </div>
      ) : (
        <>
          <ChangesList
            aria-label="Changed files"
            files={files}
            value={file}
            onValueChange={setFile}
            className="px-inset"
          />
          <div className="mt-2 min-h-0 flex-1 overflow-auto border-t border-separator">
            <DiffView
              key={file}
              path={file}
              hunks={diffs[file] ?? []}
              mode={mode}
              language={diffLanguage(file)}
              defaultNotes={notes?.[file] ?? []}
              className="rounded-none border-0"
            />
          </div>
        </>
      )}
    </div>
  );
}
