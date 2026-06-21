import { useNavigate } from "react-router-dom";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ScrollTextIcon, ArrowRightIcon } from "lucide-react";

const RULES = [
  {
    title: "Authentic Products Only",
    body: "You must only list genuine products that you own the rights to sell. Counterfeit, replica, or stolen goods are strictly prohibited and will result in immediate removal.",
  },
  {
    title: "Accurate Listings",
    body: "All product descriptions, images, and prices must accurately represent the item being sold. Misleading or deceptive listings are not allowed.",
  },
  {
    title: "Timely Order Fulfillment",
    body: "You are responsible for shipping orders promptly and providing tracking information where applicable. Repeated failures to fulfill orders will result in account suspension.",
  },
  {
    title: "Respectful Communication",
    body: "All interactions with customers and platform staff must be professional and respectful. Harassment, threatening language, or abusive behavior is grounds for immediate ban.",
  },
  {
    title: "Legal Compliance",
    body: "You are solely responsible for complying with all applicable local, national, and international laws including tax obligations, consumer protection laws, and import/export regulations.",
  },
  {
    title: "No Prohibited Items",
    body: "The sale of weapons, drugs, adult content, counterfeit currency, or any other prohibited items is strictly forbidden on this platform.",
  },
  {
    title: "Data & Privacy",
    body: "You may not collect, store, or misuse customer personal data. Any customer data you receive through orders must be used solely for fulfilling that order.",
  },
  {
    title: "Platform Commission & Fees",
    body: "You agree to the platform's fee structure, which may be updated with notice. Attempting to conduct transactions off-platform to avoid fees is a violation.",
  },
];

export default function SellerRulesPage() {
  const navigate = useNavigate();
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-3xl w-full px-6 py-12">
        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <ScrollTextIcon className="h-7 w-7 text-primary" />
          <h1 className="text-2xl font-bold">Seller Code of Conduct</h1>
        </div>
        <p className="text-muted-foreground text-sm mb-8">
          Please read and accept the following rules before applying to become a
          seller on our platform. Violations of these rules may result in your
          store being suspended or permanently removed.
        </p>

        <Separator className="mb-8" />

        {/* Rules */}
        <ol className="space-y-6">
          {RULES.map((rule, i) => (
            <li key={rule.title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
              >
                {i + 1}
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">{rule.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {rule.body}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <Separator className="my-8" />

        {/* Accept */}
        <div className="flex items-start gap-3 mb-6">
          <Checkbox
            id="accept"
            checked={accepted}
            onCheckedChange={(v) => setAccepted(Boolean(v))}
          />
          <label
            htmlFor="accept"
            className="text-sm leading-relaxed cursor-pointer"
          >
            I have read and agree to abide by all of the rules of conduct listed
            above. I understand that violations may result in my seller account
            being suspended or permanently banned.
          </label>
        </div>

        <div className="flex gap-3">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Go back
          </Button>
          <Button
            type="button"
            disabled={!accepted}
            onClick={() => navigate("/become-a-seller/apply")}
          >
            Continue to application
            <ArrowRightIcon className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
