import { useCallback, useEffect, useState } from "react";
import {
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRoundPlus,
} from "lucide-react";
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
import { centerService } from "@/services/admin/centerService";
import { toast } from "sonner";

export function CenterAdminManager({ centerId }) {
  const [admins, setAdmins] = useState([]);
  const [centerOwnerId, setCenterOwnerId] = useState(null);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addingAdminId, setAddingAdminId] = useState(null);

  const [editAdmin, setEditAdmin] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [updating, setUpdating] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const [newAdmin, setNewAdmin] = useState({
    name: "",
    email: "",
    password: "",
  });

  const loadAdmins = useCallback(async () => {
    if (!centerId) return;

    setLoadingAdmins(true);

    try {
      const response = await centerService.getCenterDetails(centerId);
      setAdmins(response.data?.center_admins || []);
      setCenterOwnerId(response.data?.center?.user_id ?? null);
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not load Center Admins."
      );
    } finally {
      setLoadingAdmins(false);
    }
  }, [centerId]);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  useEffect(() => {
    if (!addModalOpen) return;

    let cancelled = false;

    const timer = setTimeout(async () => {
      setSearching(true);

      try {
        const response = await centerService.searchCenterAdmins(
          centerId,
          search
        );

        if (!cancelled) {
          setResults(response.data || []);
        }
      } catch (error) {
        if (!cancelled) {
          setResults([]);
          toast.error(
            error?.response?.data?.message || "Could not search Center Admins."
          );
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [addModalOpen, centerId, search]);

  const assignExisting = async (userId) => {
    setAddingAdminId(userId);

    try {
      await centerService.assignCenterAdmin(centerId, userId);
      window.location.reload();
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not add this Centeradmin."
      );
    } finally {
      setAddingAdminId(null);
    }
  };

  const createNew = async (event) => {
    event.stopPropagation();
    event.preventDefault();
    setSaving(true);

    try {
      await centerService.createCenterAdmin({
        center_id: centerId,
        ...newAdmin,
      });

      // Reload /settings to close all dialogs and refresh the Centers list.
      window.location.reload();
    } catch (error) {
      const validationErrors = error?.response?.data?.errors;
      const message = validationErrors
        ? Object.values(validationErrors).flat().join(" ")
        : error?.response?.data?.message;

      toast.error(message || "Could not create the Centeradmin.");
      setSaving(false);
    }
  };

  const openEditAdmin = (admin) => {
    setEditAdmin(admin);
    setEditForm({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
    });
  };

  const saveAdminDetails = async (event) => {
    event.stopPropagation();
    event.preventDefault();

    if (!editAdmin) return;

    setUpdating(true);

    try {
      const response = await centerService.updateCenterAdmin(
        centerId,
        editAdmin.id,
        {
          name: editForm.name.trim(),
          email: editForm.email.trim(),
          password: editForm.password,
        }
      );

      toast.success(response.message || "Centeradmin details updated.");
      setEditAdmin(null);
      await loadAdmins();
    } catch (error) {
      const validationErrors = error?.response?.data?.errors;
      const message = validationErrors
        ? Object.values(validationErrors).flat().join(" ")
        : error?.response?.data?.message;

      toast.error(message || "Could not update Centeradmin details.");
    } finally {
      setUpdating(false);
    }
  };

  const removeAdmin = async (userId) => {
    setRemovingId(userId);

    try {
      const response = await centerService.removeCenterAdmin(
        centerId,
        userId
      );

      toast.success(
        response.message || "Centeradmin removed from this center."
      );
      await loadAdmins();
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          "Could not remove this Centeradmin."
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <>
      <section className="rounded-2xl border border-border/60 bg-muted/20 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Center Admins
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Click an admin to edit their shared account details.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="gap-2 rounded-xl"
          >
            <Plus className="h-4 w-4" />
            Add another Center Admin
          </Button>
        </div>

        {loadingAdmins ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : admins.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No Center Admins are assigned to this center.
          </p>
        ) : (
          <div className="space-y-2">
            {admins.map((admin) => {
              const isOwner = String(admin.id) === String(centerOwnerId);

              return (
                <div
                  key={admin.id}
                  className="flex items-center justify-between gap-3 rounded-xl border bg-background/70 p-3"
                >
                  <button
                    type="button"
                    onClick={() => openEditAdmin(admin)}
                    className="min-w-0 flex-1 text-left"
                    title="Edit this Centeradmin's shared account details"
                  >
                    <p className="truncate text-sm font-semibold">
                      {admin.name || "Unnamed user"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {admin.email || "No email"}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs text-primary">
                      <Pencil className="h-3 w-3" />
                      Edit details
                    </span>
                  </button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isOwner || removingId === admin.id}
                    onClick={() => removeAdmin(admin.id)}
                    title={
                      isOwner
                        ? "The center owner cannot be removed"
                        : "Remove this admin from this center"
                    }
                  >
                    {removingId === admin.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    Remove
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>Add a Centeradmin</DialogTitle>
            <DialogDescription>
              Assign an existing Centeradmin from your linked centers or create
              a new account for this center.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5">
            <section className="space-y-3 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">
                Add an existing Centeradmin
              </h3>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name or email"
                  className="pl-9"
                />
              </div>

              <div className="max-h-48 space-y-2 overflow-y-auto">
                {searching ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : results.length === 0 ? (
                  <p className="py-3 text-sm text-muted-foreground">
                    No other Center Admins found in your linked centers.
                  </p>
                ) : (
                  results.map((admin) => (
                    <div
                      key={admin.id}
                      className="flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {admin.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-xs text-muted-foreground">
                            {admin.email}
                          </p>

                          {(admin.center_names || []).map((centerName) => (
                            <span
                              key={`${admin.id}-${centerName}`}
                              className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
                            >
                              {centerName}
                            </span>
                          ))}
                        </div>
                      </div>

                      <Button
                        onClick={() => assignExisting(admin.id)}
                        disabled={addingAdminId === admin.id}
                      >
                        {addingAdminId === admin.id ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Adding...
                          </>
                        ) : (
                          "Add"
                        )}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </section>

            <div className="flex items-center gap-3 text-xs font-semibold uppercase text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              Or create a new Centeradmin
              <span className="h-px flex-1 bg-border" />
            </div>

            <form
              onSubmit={createNew}
              className="space-y-3 rounded-xl border p-4"
            >
              <div className="space-y-2">
                <Label htmlFor="new-center-admin-name">Name</Label>
                <Input
                  id="new-center-admin-name"
                  required
                  maxLength={255}
                  value={newAdmin.name}
                  onChange={(event) =>
                    setNewAdmin({ ...newAdmin, name: event.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-center-admin-email">Email</Label>
                <Input
                  id="new-center-admin-email"
                  type="email"
                  required
                  value={newAdmin.email}
                  onChange={(event) =>
                    setNewAdmin({ ...newAdmin, email: event.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-center-admin-password">Password</Label>
                <Input
                  id="new-center-admin-password"
                  type="password"
                  required
                  minLength={6}
                  value={newAdmin.password}
                  onChange={(event) =>
                    setNewAdmin({ ...newAdmin, password: event.target.value })
                  }
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => setAddModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Create and assign
                </Button>
              </DialogFooter>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!editAdmin}
        onOpenChange={(open) => !open && setEditAdmin(null)}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Edit Centeradmin details</DialogTitle>
            <DialogDescription>
              These shared login details apply at every center this admin is
              assigned to. Leave password blank to keep it unchanged.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={saveAdminDetails} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-center-admin-name">Name</Label>
              <Input
                id="edit-center-admin-name"
                required
                maxLength={255}
                value={editForm.name}
                onChange={(event) =>
                  setEditForm({ ...editForm, name: event.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-center-admin-email">Email</Label>
              <Input
                id="edit-center-admin-email"
                type="email"
                required
                value={editForm.email}
                onChange={(event) =>
                  setEditForm({ ...editForm, email: event.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-center-admin-password">New password</Label>
              <Input
                id="edit-center-admin-password"
                type="password"
                minLength={6}
                placeholder="Leave blank to keep current password"
                value={editForm.password}
                onChange={(event) =>
                  setEditForm({ ...editForm, password: event.target.value })
                }
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={updating}
                onClick={() => setEditAdmin(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updating}>
                {updating && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save details
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}