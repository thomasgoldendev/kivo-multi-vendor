import { useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useStorePageDataBySlug } from "@/hooks/useStorePage";
import { storeApi } from "@/api/store.api";
import { useCustomizationEditor } from "@/stores/customization.editor.store";
import { hydrateCustomization } from "@/lib/customization/hydrate";
import CraftEditorShell from "@/components/storefront/craft/CraftEditorShell";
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
    return (
      <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
        Loading editor…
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
