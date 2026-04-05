import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
  phone: z.string(),
  image: z.string(),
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

  const defaultValues: UserFormValues = {
    name: "",
    phone: "",
    image: "",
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

  const load = async (pageNum = page) => {
    setLoading(true);
    try {
      const result = await userApi.getDisplay(pageNum);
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
  }, [page]);

  const openEdit = (item: UserDisplay) => {
    setEditItem(item);
    reset({
      name: item.name,
      phone: item.phone ?? "",
      image: item.image ?? "",
      role: item.role,
    });
    setDialogOpen(true);
  };

  const submitUser = async (values: UserFormValues) => {
    if (!editItem || !values.name.trim()) return;

    await userApi.update(editItem.id, {
      name: values.name.trim(),
      phone: values.phone.trim() || undefined,
      image: values.image.trim() || undefined,
      role: values.role,
    });

    setDialogOpen(false);
    reset(defaultValues);
    load(page);
  };

  const handleDelete = async (id: string) => {
    await userApi.remove(id);
    load(page);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Users</h2>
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
              <div className="space-y-1">
                <Label>Phone</Label>
                <Input {...register("phone")} placeholder="Optional" />
              </div>
              <div className="space-y-1">
                <Label>Image URL</Label>
                <Input {...register("image")} placeholder="Optional" />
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
              <Button type="submit">Save</Button>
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
                          ).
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
                  colSpan={6}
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
