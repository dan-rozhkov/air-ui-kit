import { useEffect, useState } from "react";
import { cn } from "./cn";
import { CheckIcon, CopyIcon } from "./icons";

export type CodeLanguage = "bash" | "json" | "ts" | "kotlin" | "yaml" | "hocon" | "text";

type Kind = "keyword" | "string" | "number" | "comment" | "call" | "constant" | "field" | "plain";

const keywords: Record<CodeLanguage, string[]> = {
  ts: "import export from default const let var function return if else for of in do while break continue switch case async await new delete typeof instanceof void yield throw try catch finally type interface enum extends implements class abstract static readonly public private protected this super as satisfies true false null undefined".split(
    " ",
  ),
  kotlin:
    "package import fun val var const lateinit class interface enum sealed data object companion init constructor typealias if else when for in is as by do while break continue return throw try catch finally this super true false null public private protected internal override open abstract suspend inline vararg".split(
      " ",
    ),
  bash: "if then elif else fi for while until in do done case esac function local export set return break continue".split(
    " ",
  ),
  json: "true false null".split(" "),
  yaml: "true false null".split(" "),
  hocon: "include true false null".split(" "),
  text: [],
};

export const kindClass: Record<Kind, string> = {
  keyword: "text-syntax-keyword",
  string: "text-syntax-string",
  number: "text-syntax-number",
  comment: "text-syntax-comment",
  call: "text-syntax-function",
  constant: "text-syntax-constant",
  field: "text-syntax-field",
  plain: "",
};

// A small tokenizer: enough for snippets in mockups, not a parser.
export function tokenize(line: string, lang: CodeLanguage): { text: string; kind: Kind }[] {
  if (lang === "text") return [{ text: line, kind: "plain" }];
  // A block comment's inner lines start with a star; a line knows nothing of the one above.
  const comment =
    lang === "bash" || lang === "yaml"
      ? "#.*"
      : lang === "hocon"
        ? "#.*|\\/\\/.*"
        : "\\/\\/.*|\\/\\*.*?(?:\\*\\/|$)|^\\s*\\*(?:\\/|\\s.*|$)";
  const re = new RegExp(
    [
      `(?<comment>${comment})`,
      `(?<string>"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`[^\`]*\`)`,
      "(?<number>\\b\\d+(?:\\.\\d+)?\\b)",
      "(?<flag>(?<=\\s)--?[A-Za-z][\\w-]*)",
      "(?<variable>\\$\\{?\\??\\w+\\}?)",
      "(?<word>[A-Za-z_][\\w.-]*)",
    ].join("|"),
    "g",
  );
  const out: { text: string; kind: Kind }[] = [];
  let last = 0;
  // In a shell line the first word, and the first after && | ;, is the command.
  let command = lang === "bash";
  for (const m of line.matchAll(re)) {
    const between = line.slice(last, m.index);
    if (between) out.push({ text: between, kind: "plain" });
    if (lang === "bash" && /(&&|\||;)/.test(between)) command = true;
    const g = m.groups ?? {};
    const text = m[0];
    const after = line.slice(m.index + text.length);
    let kind: Kind = "plain";
    if (g.comment) kind = "comment";
    else if (g.string) kind = lang === "json" && /^\s*:/.test(after) ? "field" : "string";
    else if (g.number) kind = "number";
    else if (g.flag || g.variable) kind = "constant";
    else if (g.word) {
      if (keywords[lang].includes(text)) kind = "keyword";
      else if (lang === "yaml" && /^\s*:/.test(after)) kind = "field";
      else if (lang === "hocon" && /^\s*[:={]/.test(after)) kind = "field";
      else if (command) kind = "call";
      else if (lang !== "bash" && after.startsWith("(")) kind = "call";
    }
    if (!g.comment) command = false;
    out.push({ text, kind });
    last = m.index + text.length;
  }
  if (last < line.length) out.push({ text: line.slice(last), kind: "plain" });
  return out;
}

type CodeBlockProps = {
  code: string;
  language?: CodeLanguage;
  /** A file name or a label above the code. */
  title?: string;
  lineNumbers?: boolean;
  className?: string;
};

// Int UI Code.Block: editor colours from the New UI scheme, a header with the
// file name and a Copy button, optional line numbers.
export function CodeBlock({
  code,
  language = "text",
  title,
  lineNumbers,
  className,
}: CodeBlockProps) {
  const lines = code.replace(/\n$/, "").split("\n");
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <figure
      className={cn(
        "group/code relative overflow-hidden rounded-md border border-code-block-border bg-code-block-bg",
        className,
      )}
    >
      {title ? (
        <figcaption className="flex h-8 items-center border-b border-code-block-border pr-10 pl-3 text-xs text-muted">
          <span className="truncate font-mono">{title}</span>
        </figcaption>
      ) : null}
      <button
        type="button"
        aria-label={copied ? "Copied" : title ? `Copy ${title}` : "Copy code"}
        onClick={() => {
          void navigator.clipboard?.writeText(code).catch(() => {});
          setCopied(true);
        }}
        className={cn(
          "absolute top-1 right-1 grid size-6 place-items-center rounded-sm text-muted outline-none hover:bg-hover hover:text-fg",
          "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-focus",
          !title && "opacity-0 group-hover/code:opacity-100 focus-visible:opacity-100",
        )}
      >
        {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
      <pre className="overflow-x-auto py-2.5 font-mono text-xs leading-5 text-editor-fg">
        <code className="grid min-w-max">
          {lines.map((line, i) => (
            <span key={i} className="flex pr-3">
              {lineNumbers ? (
                <span
                  aria-hidden="true"
                  className="w-10 shrink-0 pr-3 text-right text-editor-line-number select-none"
                >
                  {i + 1}
                </span>
              ) : (
                <span className="w-3 shrink-0" />
              )}
              <span>
                {tokenize(line, language).map((t, j) =>
                  t.kind === "plain" ? (
                    t.text
                  ) : (
                    <span
                      key={j}
                      className={cn(
                        kindClass[t.kind],
                        t.kind === "comment" && "[font-style:var(--syntax-comment-italic)]",
                      )}
                    >
                      {t.text}
                    </span>
                  ),
                )}
                {line === "" ? "​" : null}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
