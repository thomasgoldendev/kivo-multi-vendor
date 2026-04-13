import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useDebouncedCallback } from "use-debounce";
import { userApi, type UserDisplay } from "@/api/user.api";
import type { User, UserRole } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { TablePagination } from "@/components/ui/table-pagination";

const ROLES = ["CUSTOMER", "SELLER", "ADMIN"] as const;

const userFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().optional(),
  password: z.string().optional(),
  phone: z.string().optional(),
  role: z.enum(ROLES),
});

type UserFormValues = z.infer<typeof userFormSchema>;

const roleVariant: Record<UserRole, "default" | "secondary" | "destructive"> = {
  CUSTOMER: "secondary",
  SELLER: "default",
  ADMIN: "destructive",
};

export default function UsersPanel() {
  const [items, setItems] = useState<UserDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<UserDisplay | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const defaultValues: UserFormValues = {
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "CUSTOMER",
  };

  const {
    register,
    control,
    reset,
    handleSubmit: handleFormSubmit,
  } = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues,
  });

  const debouncedSearch = useDebouncedCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, 400);

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      const result = await userApi.getDisplay(pageNum, 10, search || undefined);
      setItems(result.data);
      setTotalPages(result.meta.totalPages);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, search]);

  const openCreate = () => {
    setEditItem(null);
    setAvatarFile(null);
    reset(defaultValues);
    setDialogOpen(true);
  };

  const openEdit = (item: UserDisplay) => {
    setEditItem(item);
    setAvatarFile(null);
    reset({
      name: item.name,
      phone: item.phone ?? "",
      role: item.role as (typeof ROLES)[number],
    });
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
        });
        userId = created.id;
      }
      if (avatarFile) {
        await userApi.uploadAvatar(userId, avatarFile);
        setAvatarFile(null);
      }
      setDialogOpen(false);
      reset(defaultValues);
      load(page);
    } catch (e) {
      console.error("User save failed:", e);
    }
  };

  const handleDelete = async (id: string) => {
    await userApi.remove(id);
    load(page);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Users</h2>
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user profile information.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleFormSubmit(submitUser)}>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input {...register("name")} />
              </div>
              {!editItem && (
                <>
                  <div className="space-y-1">
                    <Label>Email</Label>
                    <Input type="email" {...register("email")} />
                  </div>
                  <div className="space-y-1">
                    <Label>Password</Label>
                    <Input type="password" {...register("password")} />
                  </div>
                </>
              )}
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input {...register("phone")} placeholder="Optional" />
              </div>
              <div className="space-y-1">
                <Label>Avatar (optional)</Label>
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
              <div className="space-y-1">
                <Label>Role</Label>
                <Controller
                  control={control}
                  name="role"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="submit">{editItem ? "Save" : "Create"}</Button>
            </DialogFooter>
          </form>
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
              <TableHead>Verified</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <img
                    src={item.image ?? "/uploads/users/no_img.jpg"}
                    alt={item.name}
                    className="h-9 w-9 rounded-full object-cover border"
                    onError={(e) =>
                      ((e.target as HTMLImageElement).src =
                        "/uploads/users/no_img.jpg")
                    }
                  />
                </TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>{item.email}</TableCell>
                <TableCell>
                  <Badge variant={roleVariant[item.role as UserRole]}>
                    {item.role}
                  </Badge>
                </TableCell>
                <TableCell>{item.emailVerified ? "Yes" : "No"}</TableCell>
                <TableCell>
                  {new Date(item.createdAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(item)}
                  >
                    Edit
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
                  colSpan={7}
                  className="text-center text-muted-foreground"
                >
                  No users found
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
