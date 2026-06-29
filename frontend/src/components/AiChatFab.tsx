import { useState } from "react";
import { BotIcon, XIcon } from "lucide-react";
import AiChat from "@/components/AiChat";
import { useAuthStore } from "@/stores/auth.store";
import { useIsMobile } from "@/hooks/use-mobile";
import { useResizablePanel } from "@/hooks/useResizablePanel";

const PANEL_STORAGE_KEY = "cheebo-ai-chat-size";
const DEFAULT_SIZE = { width: 384, height: 540 };
const MIN_SIZE = { width: 320, height: 380 };
// Coarse safety net for the persisted size; the precise fit (leaving room for
// the FAB and viewport edges) is handled by the max-w/max-h classes below.
const VIEWPORT_MARGIN = 48;

export default function AiChatFab() {
  const [open, setOpen] = useState(false);
  const role = useAuthStore((s) => s.user?.role);
  const isMobile = useIsMobile();
  const { size, beginResize, isResizing } = useResizablePanel({
    storageKey: PANEL_STORAGE_KEY,
    defaultSize: DEFAULT_SIZE,
    minSize: MIN_SIZE,
    margin: VIEWPORT_MARGIN,
  });

  // The dashboard is shared by admins and sellers (ADMIN_AND_SELLER route),
  // but the AI assistant is admin-only.
  if (role !== "ADMIN") return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Floating chat panel — anchored bottom-right, grows toward top-left */}
      {open && (
        <div
          className={`relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-2xl
            w-[calc(100vw-3rem)] h-[70dvh]
            md:max-h-[calc(100dvh-7.5rem)] md:max-w-[calc(100vw-3rem)]
            ${isResizing ? "select-none" : ""}`}
          style={isMobile ? undefined : { width: size.width, height: size.height }}
        >
          {/* Corner resize handle (pointer-only enhancement; md and up) */}
          <div
            onPointerDown={beginResize}
            role="separator"
            aria-label="Resize chat panel"
            aria-orientation="vertical"
            title="Drag to resize"
            className="absolute left-0 top-0 z-10 hidden h-5 w-5 cursor-nwse-resize touch-none items-center justify-center text-muted-foreground/60 hover:text-foreground md:flex"
          >
            <svg viewBox="0 0 10 10" className="h-2.5 w-2.5" aria-hidden="true">
              <path
                d="M1 5 L5 1 M1 9 L9 1"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>

          <div className="flex items-center justify-between border-b bg-muted/40 py-2 pl-7 pr-3">
            <span className="text-sm font-semibold">AI Assistant</span>
            <button
              onClick={() => setOpen(false)}
              className="rounded-md p-1 hover:bg-muted transition-colors"
              aria-label="Close chat"
            >
              <XIcon className="h-4 w-4" />
            </button>
          </div>
          <AiChat hideHeader />
        </div>
      )}

      {/* FAB button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 transition-colors"
        aria-label="Open AI chat"
      >
        <BotIcon className="h-6 w-6" />
      </button>
    </div>
  );
}
