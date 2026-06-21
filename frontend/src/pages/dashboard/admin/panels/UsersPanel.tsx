import { useState } from "react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api-error";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { useQueryClient } from "@tanstack/react-query";
import { userApi, type UserDisplay } from "@/api/user.api";
import type { UserRole } from "@/types";
import { USER_ROLES } from "@/constants/enums";
import { useAdminUsers, adminKeys } from "@/hooks/useAdminDashboard";
import { useAuthStore } from "@/stores/auth.store";
import { placeholderUser } from "@/constants/placeholders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { TablePagination } from "@/components/ui/table-pagination";

const userFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  password: z.string().optional(),
  phone: z.string().optional(),
  role: z.enum(USER_ROLES),
  isPremium: z.boolean(),
});

type UserFormValues = z.infer<typeof userFormSchema>;

export default function UsersPanel() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "ADMIN") {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h2 className="text-lg font-semibold">Users</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this panel.
        </p>
      </div>
    );
  }

  return <UsersPanelContent />;
}

function UsersPanelContent() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<UserDisplay | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const { data, isLoading: loading } = useAdminUsers(page, search);
  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const defaultValues: UserFormValues = {
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "CUSTOMER",
    isPremium: false,
  };

  const form = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: adminKeys.users(page, search) });

  const openCreate = () => {
    setEditItem(null);
    setAvatarFile(null);
    form.reset(defaultValues);
    setDialogOpen(true);
  };

  const submitUser = async (values: UserFormValues) => {
    if (!values.name.trim()) return;
    try {
      let userId: string;
      if (editItem) {
        await userApi.update(editItem.id, {
          name: values.name.trim(),
          phone: values.phone?.trim() || undefined,
          role: values.role,
          isPremium: values.isPremium,
        });
        userId = editItem.id;
      } else {
        if (!values.email?.trim() || !values.password?.trim()) return;
        const created = await userApi.create({
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password.trim(),
          phone: values.phone?.trim() || undefined,
          role: values.role,
          isPremium: values.isPremium,
        });
        userId = created.id;
      }
      if (avatarFile) {
        await userApi.uploadAvatar(userId, avatarFile);
        setAvatarFile(null);
      }
      setDialogOpen(false);
      form.reset(defaultValues);
      invalidate();
    } catch (e) {
      const msg = getApiError(e) ?? "Failed to save user";
      form.setError("root", { message: msg });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await userApi.remove(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to delete user");
    }
  };

  const handleBan = async (id: string, ban: boolean) => {
    try {
      if (ban) await userApi.ban(id);
      else await userApi.unban(id);
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update user");
    }
  };

  const handleRoleChange = async (id: string, role: UserRole) => {
    try {
      await userApi.update(id, { role });
      invalidate();
    } catch (e) {
      toast.error(getApiError(e) ?? "Failed to update role");
    }
  };

  const handleTogglePremium = async (id: string, isPremium: boolean) => {
    try {
      await userApi.update(id, { isPremium });
      invalidate();
    } catch (e) {
      toast.error(
        getApiError(e) ?? "Failed to update premium status",
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">Users</h2>
          <p className="text-sm text-muted-foreground">
            Manage accounts, roles, premium access, and bans.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search users..."
            className="w-60"
            onChange={(e) => debouncedSearch(e.target.value)}
          />
          <Button onClick={openCreate}>Add User</Button>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col">
          <DialogHeader>
            <DialogTitle>{editItem ? "Edit User" : "New User"}</DialogTitle>
            <DialogDescription>
              {editItem
                ? "Update user profile information."
                : "Create a new user account."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(submitUser)}
              className="flex min-h-0 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {!editItem && (
                  <>
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="Optional" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-1">
                  <FormLabel>Avatar (optional)</FormLabel>
                  {editItem?.image && !avatarFile && (
                    <img
                      src={editItem.image}
                      alt="Current avatar"
                      className="mb-2 h-16 w-16 rounded-full object-cover border"
                    />
                  )}
                  {avatarFile && (
                    <div className="mb-2 flex items-center gap-2">
                      <img
                        src={URL.createObjectURL(avatarFile)}
                        alt="Preview"
                        className="h-16 w-16 rounded-full object-cover border"
                      />
                      <button
                        type="button"
                        onClick={() => setAvatarFile(null)}
                        className="text-sm text-destructive underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) setAvatarFile(file);
                      e.target.value = "";
                    }}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {USER_ROLES.map((r) => (
                            <SelectItem key={r} value={r}>
                              {r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="isPremium"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <FormLabel>Premium Account</FormLabel>
                        <p className="text-xs text-muted-foreground">
                          Grants access to premium templates and removes product
                          limits.
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              {form.formState.errors.root && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.root.message}
                </p>
              )}
              <DialogFooter className="border-t pt-4">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Saving..." : editItem ? "Save" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Avatar</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Premium</TableHead>
              <TableHead>Verified</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow
                key={item.id}
                className={item.isBanned ? "bg-destructive/10" : undefined}
              >
                <TableCell>
                  <img
                    src={item.image ?? placeholderUser}
                    alt={item.name}
                    className="h-9 w-9 rounded-full object-cover border"
                    onError={(e) =>
                      ((e.target as HTMLImageElement).src = placeholderUser)
                    }
                  />
                </TableCell>
                <TableCell>
                  {item.name}
                  {item.isBanned && (
                    <Badge variant="destructive" className="ml-2 text-xs">
                      Banned
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{item.email}</TableCell>
                <TableCell>
                  <Select
                    value={item.role}
                    onValueChange={(val) =>
                      handleRoleChange(item.id, val as UserRole)
                    }
                  >
                    <SelectTrigger className="h-7 w-28 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {USER_ROLES.map((r) => (
                        <SelectItem key={r} value={r} className="text-xs">
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={() =>
                      handleTogglePremium(item.id, !item.isPremium)
                    }
                    aria-label={
                      item.isPremium
                        ? `Remove premium from ${item.name}`
                        : `Grant premium to ${item.name}`
                    }
                    title="Toggle premium"
                    className="rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {item.isPremium ? (
                      <Badge
                        variant="default"
                        className="cursor-pointer hover:opacity-90"
                      >
                        Premium
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="cursor-pointer hover:bg-accent"
                      >
                        Free
                      </Badge>
                    )}
                  </button>
                </TableCell>
                <TableCell>
                  {item.emailVerified ? (
                    <Badge variant="secondary">Verified</Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      Unverified
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {new Date(item.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    variant={item.isBanned ? "outline" : "secondary"}
                    size="sm"
                    onClick={() => handleBan(item.id, !item.isBanned)}
                  >
                    {item.isBanned ? "Unban" : "Ban"}
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" size="sm">
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete user?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete {item.name} ({item.email}
                          ) along with their stores, orders, and sessions. This
                          action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
            {items.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="py-10 text-center text-sm text-muted-foreground"
                >
                  No users found. Try a different search, or add a user.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}
      <TablePagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
