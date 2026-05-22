import { useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { storeApi } from "@/api/store.api";
import { getApiError } from "@/lib/api-error";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import type { StorePageData } from "@/api/store.api";

const EXAMPLES = [
  "Dark luxury fashion — deep blacks, gold accents, serif fonts",
  "Bright and playful kids toys — pastel colors, rounded corners",
  "Minimal tech store — lots of white space, monochrome, sharp edges",
  "Warm artisan bakery — earthy tones, elegant script font",
  "Bold streetwear brand — neon accents, dark background, urban feel",
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: number;
  pageData: StorePageData;
}

export default function AiRedesignDialog({ open, onOpenChange, storeId, pageData }: Props) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const replaceAll = useCustomizationEditor((s) => s.replaceAll);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const design = await storeApi.aiRedesign(storeId, {
        prompt: prompt.trim(),
        storeName: pageData.name,
        storeDescription: pageData.description ?? "",
      });
      replaceAll(design);
      toast.success("New design applied — review it and save when happy.");
      onOpenChange(false);
      setPrompt("");
    } catch (e) {
      const msg = getApiError(e) ?? "AI redesign failed. Try again.";
      console.error("[AI Redesign]", e);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-violet-500" />
            AI Store Redesign
          </DialogTitle>
          <DialogDescription>
            Describe your store's style and the AI will generate a complete new
            design — colors, fonts, layout and more. Your products and images
            are not affected.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          <Textarea
            placeholder="e.g. dark luxury fashion store with gold accents…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            className="resize-none text-sm"
            disabled={loading}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleGenerate();
            }}
          />

          {/* Example chips */}
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Try an example:</p>
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  disabled={loading}
                  className="rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:border-violet-400 hover:text-violet-600 transition-colors disabled:opacity-40"
                >
                  {ex.split("—")[0].trim()}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!prompt.trim() || loading}
              onClick={handleGenerate}
              className="gap-1.5 bg-violet-600 hover:bg-violet-700 text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
