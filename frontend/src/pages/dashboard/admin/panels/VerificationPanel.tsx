import { useState } from "react";
import ProductVerificationPanel from "./ProductVerificationPanel";
import StoreVerificationPanel from "./StoreVerificationPanel";
import SellerApplicationsPanel from "./SellerApplicationsPanel";

const TABS = [
  { key: "products", label: "Products" },
  { key: "stores", label: "Stores" },
  { key: "seller-applications", label: "Seller Applications" },
] as const;

type VerifyTab = (typeof TABS)[number]["key"];

export default function VerificationPanel() {
  const [tab, setTab] = useState<VerifyTab>("products");

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Verification</h2>

      {/* Tab switcher */}
      <div className="flex gap-1 border-b">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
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

      {tab === "products" ? (
        <ProductVerificationPanel />
      ) : tab === "stores" ? (
        <StoreVerificationPanel />
      ) : (
        <SellerApplicationsPanel />
      )}
    </div>
  );
}
