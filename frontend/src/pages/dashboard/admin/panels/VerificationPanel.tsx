import { useState } from "react";
import ProductVerificationPanel from "./ProductVerificationPanel";
import StoreVerificationPanel from "./StoreVerificationPanel";
import SellerApplicationsPanel from "./SellerApplicationsPanel";
import { useAuthStore } from "@/stores/auth.store";

const TABS = [
  { key: "products", label: "Products" },
  { key: "stores", label: "Stores" },
  { key: "seller-applications", label: "Seller Applications" },
] as const;

type VerifyTab = (typeof TABS)[number]["key"];

function VerificationPanelContent() {
  const [tab, setTab] = useState<VerifyTab>("products");

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Verification</h2>

      {/* Tab switcher */}
      <div role="tablist" aria-label="Verification queues" className="flex gap-1 border-b">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`verification-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`verification-panel-${key}`}
            onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`verification-panel-${tab}`}
        aria-labelledby={`verification-tab-${tab}`}
      >
        {tab === "products" ? (
          <ProductVerificationPanel />
        ) : tab === "stores" ? (
          <StoreVerificationPanel />
        ) : (
          <SellerApplicationsPanel />
        )}
      </div>
    </div>
  );
}

export default function VerificationPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Verification</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <VerificationPanelContent />;
}
