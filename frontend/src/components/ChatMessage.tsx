import { type CSSProperties, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { BotIcon, UserIcon } from "lucide-react";

interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
}

/**
 * Markdown element overrides. No `@tailwindcss/typography` is installed, so each
 * element is styled explicitly with utilities rather than `prose`. Tables are
 * wrapped in a horizontally scrollable container so a wide table scrolls inside
 * the bubble instead of overflowing the panel.
 */
const markdownComponents: Components = {
  p: ({ children }) => (
    <p className="leading-relaxed [&:not(:first-child)]:mt-2">{children}</p>
  ),
  h1: ({ children }) => (
    <h1 className="mt-3 mb-1 text-base font-semibold first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className="mt-3 mb-1 text-sm font-semibold first:mt-0">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-2 mb-1 text-sm font-semibold first:mt-0">{children}</h3>
  ),
  ul: ({ children }) => (
    <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-primary underline underline-offset-2"
    >
      {children}
    </a>
  ),
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-md bg-foreground/5 p-2.5 text-xs">
      {children}
    </pre>
  ),
  code: ({ className, children }) => {
    const isBlock = /language-/.test(className ?? "");
    if (isBlock) {
      return <code className={className}>{children}</code>;
    }
    return (
      <code className="rounded bg-foreground/10 px-1 py-0.5 font-mono text-[0.85em]">
        {children}
      </code>
    );
  },
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-border pl-3 text-muted-foreground">
      {children}
    </blockquote>
  ),
  table: ({ children }) => (
    <div className="my-2 overflow-x-auto rounded-md border border-border">
      <table className="w-full border-collapse text-xs">{children}</table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-foreground/5">{children}</thead>
  ),
  th: ({ children, style }: { children?: ReactNode; style?: CSSProperties }) => (
    <th
      style={style}
      className="border-b border-border px-2.5 py-1.5 text-left font-semibold whitespace-nowrap"
    >
      {children}
    </th>
  ),
  td: ({ children, style }: { children?: ReactNode; style?: CSSProperties }) => (
    <td
      style={style}
      className="border-b border-border/60 px-2.5 py-1.5 align-top"
    >
      {children}
    </td>
  ),
};

/**
 * A single chat bubble. Assistant replies are rendered as sanitized GitHub
 * flavored markdown; the user's own messages are shown verbatim as plain text.
 */
export default function ChatMessage({ role, content }: ChatMessageProps) {
  const isUser = role === "user";
  const text = content.trim();

  return (
    <div
      className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {!isUser && (
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
          <BotIcon className="h-3.5 w-3.5 text-primary" />
        </div>
      )}
      <div
        className={`max-w-[80%] min-w-0 rounded-lg px-3 py-2 text-sm ${
          isUser
            ? "whitespace-pre-wrap bg-primary text-primary-foreground"
            : "bg-muted text-foreground"
        }`}
      >
        {isUser ? (
          text
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeSanitize]}
            components={markdownComponents}
          >
            {text}
          </ReactMarkdown>
        )}
      </div>
      {isUser && (
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted">
          <UserIcon className="h-3.5 w-3.5" />
        </div>
      )}
    </div>
  );
}
