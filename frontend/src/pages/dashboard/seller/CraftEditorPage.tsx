import { useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useStorePageDataBySlug } from "@/hooks/useStorePage";
import { storeApi } from "@/api/store.api";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { hydrateCustomization } from "@/lib/customization/hydrate";
import CraftEditorShell from "@/components/storefront/craft/CraftEditorShell";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { StoreSummary } from "@/api/store.api";

export default function CraftEditorPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const { data: pageData, isLoading: loadingPage } = useStorePageDataBySlug(slug);

  // staleTime: Infinity prevents React Query from refetching on window focus,
  // which would retrigger init() and silently reset unsaved changes.
  const { data: customization, isLoading: loadingC } = useQuery({
    queryKey: ["store", "by-slug", slug, "customization"],
    queryFn: () => storeApi.getCustomizationBySlug(slug as string),
    enabled: !!slug,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const init = useCustomizationEditor((s) => s.init);
  const initialized = useRef(false);

  useEffect(() => {
    if (customization && pageData && !initialized.current) {
      init(pageData.id, hydrateCustomization(customization));
      initialized.current = true;
    }
  }, [customization, pageData, init]);

  const present = useCustomizationEditor((s) => s.present);

  if (!slug) {
    navigate("/dashboard");
    return null;
  }

  if (loadingPage || loadingC || !pageData || !present) {
    // Editor chrome only: a skeleton shaped like the editor (top toolbar, left
    // toolbox, canvas, right settings) so the surface settles in place instead
    // of flashing centred text. Token-based; the Skeleton/Spinner primitives
    // carry the prefers-reduced-motion handling.
    return (
      <div className="flex h-screen flex-col bg-background text-foreground">
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <Skeleton className="h-5 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
        <div className="flex flex-1 overflow-hidden">
          <div className="hidden w-60 shrink-0 space-y-3 border-r p-4 md:block">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="flex flex-1 items-center justify-center">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner />
              <span>Loading editor…</span>
            </div>
          </div>
          <div className="hidden w-72 shrink-0 space-y-3 border-l p-4 lg:block">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    );
  }

  const storeSummary: StoreSummary = {
    id: pageData.id,
    name: pageData.name,
    slug: pageData.slug,
    description: pageData.description ?? "",
    logoUrl: pageData.logoUrl ?? null,
    thumbnailUrl: pageData.thumbnailUrl ?? null,
    userId: "",
    currentStatus: "ACTIVE",
    aiReviewed: false,
    adminReviewed: false,
    createdAt: "",
    statusLogs: [],
  };

  return <CraftEditorShell store={storeSummary} pageData={pageData} />;
}
