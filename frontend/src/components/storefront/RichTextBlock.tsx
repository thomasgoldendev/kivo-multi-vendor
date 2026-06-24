import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { FONT_STACK, type RichTextConfig } from "@/lib/customization/types";

interface Props {
  config: RichTextConfig;
}

/**
 * Renders a Rich text section's markdown safely. `rehypeSanitize` strips any
 * raw HTML/script so seller-authored content cannot inject markup. Styling
 * (font, color, alignment, drop-cap, columns) is driven by the config.
 */
export default function RichTextBlock({ config }: Props) {
  const alignClass =
    config.align === "center"
      ? "text-center"
      : config.align === "right"
        ? "text-right"
        : "text-left";

  const dropCapClass = config.dropCap
    ? "first-letter:float-left first-letter:mr-2 first-letter:text-5xl first-letter:font-bold first-letter:leading-none"
    : "";

  const columnClass = config.columns === 2 ? "sm:columns-2 sm:gap-8" : "";

  return (
    <div
      className={`prose prose-sm max-w-none prose-a:text-(--store-primary) ${alignClass} ${dropCapClass} ${columnClass}`}
      style={{ fontFamily: FONT_STACK[config.font], color: config.textColor }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
      >
        {config.contentMd}
      </ReactMarkdown>
    </div>
  );
}
