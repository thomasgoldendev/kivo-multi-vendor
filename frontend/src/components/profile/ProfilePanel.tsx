import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  useMyProfile,
  useUpdateMyProfile,
  useUploadMyAvatar,
} from "@/hooks/useMyProfile";
import type { MyProfile } from "@/api/user.api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { changePassword } from "@/lib/auth-client";
import { placeholderUser } from "@/constants/placeholders";
import { CheckCircle2Icon, XCircleIcon, UploadIcon } from "lucide-react";

const MIN_PASSWORD_LENGTH = 8;

const ROLE_LABEL: Record<string, string> = {
  CUSTOMER: "Customer",
  SELLER: "Seller",
  ADMIN: "Admin",
};

/**
 * The authenticated user's profile: a read-only identity/tier header plus an
 * editable name/phone/avatar form. Shared between the customer account page and
 * the seller dashboard. Loads the full profile from the read endpoint because
 * the lightweight auth store omits `phone`.
 */
export default function ProfilePanel() {
  const { data: profile, isLoading } = useMyProfile();

  if (isLoading || !profile) {
    return (
      <div className="rounded-lg border p-6 text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }

  const memberSince = new Date(profile.createdAt).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-8">
      {/* ── Read-only identity & tier ── */}
      <section className="rounded-lg border p-6">
        <div className="flex items-start gap-4">
          <Avatar className="h-16 w-16">
            <AvatarImage src={profile.image ?? placeholderUser} />
            <AvatarFallback>
              <img
                src={placeholderUser}
                alt={profile.name}
                className="h-full w-full object-cover"
              />
            </AvatarFallback>
          </Avatar>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold">{profile.name}</span>
              <Badge variant="outline" className="text-xs">
                {ROLE_LABEL[profile.role] ?? profile.role}
              </Badge>
              {profile.isPremium && (
                <Badge className="bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900 text-xs">
                  Premium
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
              <span>{profile.email}</span>
              {profile.emailVerified ? (
                <span className="inline-flex items-center gap-1 text-green-600 dark:text-green-400">
                  <CheckCircle2Icon className="h-3.5 w-3.5" /> Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <XCircleIcon className="h-3.5 w-3.5" /> Not verified
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              Member since {memberSince}
            </p>
          </div>
        </div>
      </section>

      {/* ── Editable details ── */}
      <ProfileEditForm profile={profile} />

      {/* ── Change password ── */}
      <ChangePasswordForm />
    </div>
  );
}

/**
 * Editable name / phone / avatar. Split out so its form state can be seeded
 * from the already-loaded profile without conditionally calling hooks.
 */
function ProfileEditForm({ profile }: { profile: MyProfile }) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { mutate: updateProfile, isPending: saving } = useUpdateMyProfile();
  const { mutate: uploadAvatar, isPending: uploading } = useUploadMyAvatar();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    setError(null);
    updateProfile(
      { name: name.trim(), phone: phone.trim() },
      {
        onSuccess: () => toast.success("Profile updated."),
        onError: () => toast.error("Could not update your profile."),
      },
    );
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadAvatar(file, {
      onSuccess: () => toast.success("Avatar updated."),
      onError: () => toast.error("Could not upload your avatar."),
    });
    e.target.value = "";
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border p-6 space-y-5">
      <h2 className="font-semibold">Edit profile</h2>

      <div className="space-y-2">
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-phone">Phone</Label>
        <Input
          id="profile-phone"
          type="tel"
          value={phone}
          placeholder="e.g. +216 22 334 455"
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="profile-avatar">Avatar</Label>
        <input
          id="profile-avatar"
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            <UploadIcon className="mr-1 h-3.5 w-3.5" />
            {uploading ? "Uploading…" : "Change avatar"}
          </Button>
        </div>
      </div>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}

/**
 * Change password via Better-Auth (client-side). Requires the current
 * password and confirms the new one; on success every other active session is
 * revoked so a compromised session cannot persist. Email/password are owned by
 * Better-Auth, so there is no backend endpoint here.
 */
function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      setError("Current and new password are required.");
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(`New password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSubmitting(true);
    const res = await changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    setSubmitting(false);

    if (res?.error) {
      setError(res.error.message ?? "Could not change your password.");
      return;
    }
    toast.success("Password changed. Other sessions were signed out.");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border p-6 space-y-5">
      <h2 className="font-semibold">Change password</h2>

      <div className="space-y-2">
        <Label htmlFor="current-password">Current password</Label>
        <Input
          id="current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="new-password">New password</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm new password</Label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      <Button type="submit" disabled={submitting}>
        {submitting ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}
