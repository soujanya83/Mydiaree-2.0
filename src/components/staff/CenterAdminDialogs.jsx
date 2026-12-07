import { useEffect, useState } from "react";
import { Loader2, Pencil, Search, ShieldCheck, UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { staffService } from "@/services/admin/staffService";
import { centerService } from "@/services/admin/centerService";
import { toast } from "sonner";

export function AssignStaffCenterAdminDialog({
  centerId,
  open,
  onOpenChange,
  onAssigned,
}) {
  const [search, setSearch] = useState("");
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [assigningId, setAssigningId] = useState(null);

  useEffect(() => {
    if (!open || !centerId) return undefined;

    let cancelled = false;

    const timer = setTimeout(async () => {
      setLoading(true);

      try {
        const response = await staffService.getStaffSettings({
          center_id: centerId,
          search,
          page: 1,
          per_page: 100,
          user_type: "Staff",
        });

        const pageData = response?.data?.staff;
        const rows = pageData?.data || pageData || [];

        if (!cancelled) setStaff(rows);
      } catch (error) {
        if (!cancelled) {
          setStaff([]);
          toast.error(
            error?.response?.data?.message || "Could not load staff.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [centerId, open, search]);

  const assignStaff = async (staffMember) => {
    const userId = staffMember.userid || staffMember.id;
    setAssigningId(userId);

    try {
      const response = await staffService.promoteToCenterAdmin({
        center_id: centerId,
        user_id: userId,
      });

      toast.success(response.message || "Staff assigned as Center Admin.");
      onOpenChange(false);
      setSearch("");
      await onAssigned?.();
    } catch (error) {
      const validationErrors = error?.response?.data?.errors;
      const message = validationErrors
        ? Object.values(validationErrors).flat().join(" ")
        : error?.response?.data?.message;

      toast.error(message || "Could not assign this staff member.");
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setSearch("");
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Assign a Center Admin</DialogTitle>
          <DialogDescription>
            Choose a staff account linked to this center. Promoting the account
            changes its role to Center Admin at every center linked to it.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search staff by name or email"
              className="pl-9"
              autoFocus
            />
          </div>

          <div className="max-h-80 space-y-2 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : staff.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No staff found in this center.
              </p>
            ) : (
              staff.map((staffMember) => {
                const userId = staffMember.userid || staffMember.id;

                return (
                  <div
                    key={userId}
                    className="flex items-center justify-between gap-3 rounded-xl border bg-background/70 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {staffMember.name}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {staffMember.email}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      disabled={assigningId !== null}
                      onClick={() => assignStaff(staffMember)}
                    >
                      {assigningId === userId ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <UserRoundPlus className="mr-2 h-4 w-4" />
                      )}
                      Assign
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditCenterAdminDialog({
  centerId,
  admin,
  onOpenChange,
  onSaved,
}) {
  const open = Boolean(admin);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      name: admin?.name || "",
      email: admin?.email || "",
      password: "",
    });
  }, [admin]);

  const save = async (event) => {
    event.preventDefault();
    if (!admin) return;

    setSaving(true);

    try {
      const response = await centerService.updateCenterAdmin(
        centerId,
        admin.id,
        {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        },
      );

      toast.success(response.message || "Centeradmin details updated.");
      onOpenChange(null);
      await onSaved?.();
    } catch (error) {
      const validationErrors = error?.response?.data?.errors;
      const message = validationErrors
        ? Object.values(validationErrors).flat().join(" ")
        : error?.response?.data?.message;

      toast.error(message || "Could not update Centeradmin details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onOpenChange(null);
      }}
    >
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-4 w-4" /> Edit Centeradmin
          </DialogTitle>
          <DialogDescription>
            These are shared account details. Changes apply to this admin’s
            login at every linked center. Leave password blank to keep it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="center-admin-name">Name</Label>
            <Input
              id="center-admin-name"
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="center-admin-email">Email</Label>
            <Input
              id="center-admin-email"
              type="email"
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  email: event.target.value,
                }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="center-admin-password">New password</Label>
            <Input
              id="center-admin-password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  password: event.target.value,
                }))
              }
              placeholder="Leave blank to keep current password"
              minLength={form.password ? 6 : undefined}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(null)}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}