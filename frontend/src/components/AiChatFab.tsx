import { useState } from "react";
import { BotIcon, XIcon } from "lucide-react";
import AiChat from "@/components/AiChat";
import { useAuthStore } from "@/stores/auth.store";

export default function AiChatFab() {
  const [open, setOpen] = useState(false);
  const role = useAuthStore((s) => s.user?.role);

  // The dashboard is shared by admins and sellers (ADMIN_AND_SELLER route),
  // but the AI assistant is admin-only.
  if (role !== "ADMIN") return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Floating chat panel */}
      {open && (
        <div className="w-96 rounded-xl shadow-2xl border bg-card overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/40">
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
