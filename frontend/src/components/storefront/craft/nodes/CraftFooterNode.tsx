import { useNode } from "@craftjs/core";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import FooterForm from "../../editor/FooterForm";

export function CraftFooterNode() {
  const {
    connectors: { connect },
    isSelected,
  } = useNode((state) => ({ isSelected: state.events.selected }));

  const footer = useCustomizationEditor((s) => s.present?.footer);

  if (!footer) return null;

  return (
    <div
      ref={(el) => { if (el) connect(el); }}
      data-section="Footer"
      className={`relative cursor-pointer transition-all ${
        isSelected ? "ring-2 ring-blue-500 ring-offset-1" : "hover:ring-1 hover:ring-blue-300"
      }`}
      title="Click to edit Footer"
    >
      {!footer.enabled ? (
        <div className="flex h-12 items-center justify-center bg-muted/30 text-xs text-muted-foreground border border-dashed">
          Footer hidden — click to enable
        </div>
      ) : (
        <footer
          className="mt-0 border-t px-6 py-8"
          style={footer.background === "transparent" ? undefined : { background: footer.background }}
        >
          <div className="mx-auto max-w-6xl text-sm text-muted-foreground">
            {footer.contentMd ? (
              <div className="prose prose-sm max-w-none prose-a:text-(--store-primary)">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                  {footer.contentMd}
                </ReactMarkdown>
              </div>
            ) : (
              <p className="italic opacity-60">Footer text appears here.</p>
            )}
            {footer.socialLinks.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-3">
                {footer.socialLinks.map((link) => (
                  <li key={`${link.platform}-${link.url}`}>
                    <span className="underline" style={{ color: "var(--store-primary)" }}>
                      {link.platform}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </footer>
      )}
      {isSelected && (
        <div className="absolute top-1 left-1 rounded bg-blue-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Footer
        </div>
      )}
    </div>
  );
}

CraftFooterNode.craft = {
  displayName: "Footer",
  related: { settings: FooterForm },
};
