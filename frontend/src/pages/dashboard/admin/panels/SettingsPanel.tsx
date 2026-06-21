import { useRef, useState } from "react";
import { toast } from "sonner";
import { UploadIcon, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/auth.store";
import {
  usePlatformSettings,
  useUploadPlatformLogo,
  useSetPlatformName,
} from "@/hooks/usePlatformLogo";

function SettingsPanelContent() {
  const { logoUrl, platformName, isLoading } = usePlatformSettings();
  const { mutate: uploadLogo, isPending: uploadPending } =
    useUploadPlatformLogo();
  const { mutate: saveName, isPending: namePending } = useSetPlatformName();

  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [nameValue, setNameValue] = useState<string>("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
    e.target.value = "";
  };

  const handleUpload = () => {
    if (!file) return;
    uploadLogo(file, {
      onSuccess: () => {
        toast.success("Platform logo updated");
        setFile(null);
        setPreview(null);
      },
      onError: () => toast.error("Failed to upload logo"),
    });
  };

  const handleSaveName = () => {
    const trimmed = nameValue.trim();
    if (!trimmed) return;
    saveName(trimmed, {
      onSuccess: () => toast.success("Platform name updated"),
      onError: () => toast.error("Failed to update name"),
    });
  };

  const currentLogo = preview ?? logoUrl;

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Platform Settings</h2>
        <p className="text-sm text-muted-foreground">
          Manage global settings for the platform.
        </p>
      </div>

      {/* Platform Name */}
      <div className="rounded-lg border bg-card p-5 space-y-4">
        <div>
          <h3 className="font-medium">Platform Name</h3>
          <p className="text-sm text-muted-foreground">
            Shown in the navbar and browser tab title.
          </p>
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="platform-name">Name</Label>
            <Input
              id="platform-name"
              value={nameValue || (isLoading ? "" : platformName)}
              onChange={(e) => setNameValue(e.target.value)}
              placeholder="e.g. Cheebo"
              maxLength={60}
              disabled={isLoading || namePending}
            />
          </div>
          <Button
            size="sm"
            onClick={handleSaveName}
            disabled={
              isLoading ||
              namePending ||
              !nameValue.trim() ||
              nameValue.trim() === platformName
            }
          >
            {namePending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      {/* Platform Logo */}
      <div className="rounded-lg border bg-card p-5 space-y-4">
        <div>
          <h3 className="font-medium">Platform Logo</h3>
          <p className="text-sm text-muted-foreground">
            Shown in the navbar and used as the browser tab icon. Recommended:
            PNG or SVG, at least 64×64 px.
          </p>
        </div>

        <div className="flex items-center gap-4">
          {isLoading ? (
            <div className="h-16 w-16 rounded-lg border bg-muted animate-pulse" />
          ) : currentLogo ? (
            <img
              src={currentLogo}
              alt="Platform logo"
              className="h-16 w-auto max-w-32 rounded-lg border object-contain bg-muted p-1"
            />
          ) : (
            <div className="h-16 w-16 rounded-lg border bg-muted flex items-center justify-center">
              <ImageIcon className="h-7 w-7 text-muted-foreground" />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={uploadPending}
            >
              <UploadIcon className="h-4 w-4 mr-2" />
              {currentLogo ? "Change logo" : "Upload logo"}
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            {file && (
              <p className="text-xs text-muted-foreground truncate max-w-48">
                {file.name}
              </p>
            )}
          </div>
        </div>

        {file && (
          <div className="flex gap-2 pt-1">
            <Button size="sm" onClick={handleUpload} disabled={uploadPending}>
              {uploadPending ? "Uploading…" : "Save logo"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setFile(null);
                setPreview(null);
              }}
              disabled={uploadPending}
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SettingsPanel() {
  const role = useAuthStore((s) => s.user?.role);
  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Settings</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }
  return <SettingsPanelContent />;
}
