import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { sellerApplicationApi } from "@/api/seller-application.api";
import { useQueryClient } from "@tanstack/react-query";
import { sellerApplicationKeys } from "@/hooks/useSellerApplication";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { UserIcon, BuildingIcon, FileTextIcon, UploadIcon } from "lucide-react";

const schema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phoneNumber: z.string().min(6, "Phone number is required"),
  homeAddress: z.string().min(5, "Address is required"),
  businessDescription: z
    .string()
    .min(20, "Please describe your business (min 20 chars)")
    .max(2000),
  websiteUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

export default function SellerApplicationPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [submitting, setSubmitting] = useState(false);
  const [idDocument, setIdDocument] = useState<File | null>(null);
  const [businessLicense, setBusinessLicense] = useState<File | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      phoneNumber: "",
      homeAddress: "",
      businessDescription: "",
      websiteUrl: "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!idDocument) {
      toast.error("Please upload your national ID or passport photo");
      return;
    }
    setSubmitting(true);
    try {
      await sellerApplicationApi.apply(
        {
          ...values,
          websiteUrl: values.websiteUrl || undefined,
        },
        idDocument,
        businessLicense ?? undefined,
      );
      await qc.invalidateQueries({ queryKey: sellerApplicationKeys.my });
      toast.success("Application submitted! We'll review it shortly.");
      navigate("/dashboard");
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto max-w-2xl w-full px-6 py-12">
        <h1 className="text-2xl font-bold mb-1">Seller Application</h1>
        <p className="text-sm text-muted-foreground mb-8">
          Fill in the details below. Our team will review your application and
          respond within 2–3 business days.
        </p>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* ── Personal Info ── */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold">Personal Information</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Jane Smith" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phoneNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="+1 555 000 0000" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="homeAddress"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Home Address</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="123 Main St, City, Country"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            <Separator />

            {/* ── Business Info ── */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <BuildingIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold">Business Information</h2>
              </div>
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="businessDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Description</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Tell us about what you sell, your experience, and why you want to join our platform..."
                          rows={5}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="websiteUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Website / Social Link{" "}
                        <span className="text-muted-foreground font-normal">
                          (optional)
                        </span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder="https://yourshop.com"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </section>

            <Separator />

            {/* ── Documents ── */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <FileTextIcon className="h-4 w-4 text-muted-foreground" />
                <h2 className="font-semibold">Documents</h2>
              </div>
              <div className="space-y-4">
                {/* ID Document */}
                <div className="space-y-1.5">
                  <label htmlFor="id-document" className="text-sm font-medium">
                    National ID / Passport{" "}
                    <span className="text-destructive">*</span>
                  </label>
                  <label
                    htmlFor="id-document"
                    className="flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors hover:bg-muted/50 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background"
                  >
                    <UploadIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="flex-1 text-sm text-muted-foreground">
                      {idDocument
                        ? idDocument.name
                        : "Click to upload (JPG, PNG or PDF)"}
                    </span>
                    <input
                      id="id-document"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="sr-only"
                      onChange={(e) =>
                        setIdDocument(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>

                {/* Business License */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="business-license"
                    className="text-sm font-medium"
                  >
                    Business License{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </label>
                  <label
                    htmlFor="business-license"
                    className="flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors hover:bg-muted/50 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background"
                  >
                    <UploadIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="flex-1 text-sm text-muted-foreground">
                      {businessLicense
                        ? businessLicense.name
                        : "Click to upload (JPG, PNG or PDF)"}
                    </span>
                    <input
                      id="business-license"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="sr-only"
                      onChange={(e) =>
                        setBusinessLicense(e.target.files?.[0] ?? null)
                      }
                    />
                  </label>
                </div>
              </div>
            </section>

            {form.formState.errors.root && (
              <p className="text-sm text-destructive">
                {form.formState.errors.root.message}
              </p>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/become-a-seller/rules")}
              >
                Back
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Application"}
              </Button>
            </div>
          </form>
        </Form>
      </main>
    </div>
  );
}
