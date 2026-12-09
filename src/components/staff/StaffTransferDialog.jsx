import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Loader2, Search, Users, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { IMG_BASE_API } from "@/api/imageapi";
import { cn } from "@/lib/utils";
import { staffService } from "@/services/admin/staffService";
import { toast } from "sonner";

const TRANSFER_LIMIT = 100;

function initials(name) {
  return (name || "Staff").trim().split(/\s+/).slice(0, 2)
    .map((word) => word.charAt(0)).join("").toUpperCase() || "S";
}

function avatarUrl(path) {
  if (!path) return undefined;
  return /^https?:\/\//i.test(path) ? path : `${IMG_BASE_API}${path}`;
}

export function StaffTransferDialog({ centerId, centres, onClose, onTransferred }) {
  const [destination, setDestination] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [saving, setSaving] = useState(false);

  const sourceName = centres.find((center) => String(center.id) === String(centerId))?.name;
  const destinations = centres.filter((center) => String(center.id) !== String(centerId));
  const hasDestination = destinations.some((center) => String(center.id) === destination);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setLoadError("");
    setRows([]);
    setSelected(new Set());

    async function loadStaff() {
      const staffById = new Map();
      try {
        for (let page = 1; current; page += 1) {
          const response = await staffService.getStaffSettings({
            center_id: centerId,
            user_type: "Staff",
            page,
            per_page: 100,
          });
          if (!current) return;

          const staff = response.data?.staff;
          if (!response.status || !Array.isArray(staff?.data)) {
            throw new Error(response.message || "Could not load staff.");
          }

          for (const person of staff.data) {
            staffById.set(String(person.id), person);
          }

          const lastPage = Number(staff.last_page ?? response.pagination?.last_page ?? 1);
          if (page >= lastPage || !staff.data.length) break;
        }

        if (current) setRows([...staffById.values()]);
      } catch (error) {
        if (current) {
          setLoadError(error?.response?.data?.message || error.message || "Could not load staff.");
        }
      } finally {
        if (current) setLoading(false);
      }
    }

    loadStaff();
    return () => { current = false; };
  }, [centerId, retryCount]);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((person) =>
      [person.name, person.email].some((value) => (value || "").toLowerCase().includes(query)),
    );
  }, [rows, search]);

  const selectedRows = rows.filter((person) => selected.has(String(person.id)));
  const unselectedVisible = visibleRows.filter((person) => !selected.has(String(person.id)));
  const remainingSlots = TRANSFER_LIMIT - selected.size;

  function togglePerson(id) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else if (next.size < TRANSFER_LIMIT) next.add(id);
      return next;
    });
  }

  function selectVisible() {
    setSelected((current) => {
      const next = new Set(current);
      for (const person of visibleRows) {
        if (next.size >= TRANSFER_LIMIT) break;
        next.add(String(person.id));
      }
      return next;
    });
  }

  async function transfer(event) {
    event.preventDefault();
    if (loading || loadError || saving || !hasDestination || !selected.size) return;
    setSaving(true);
    try {
      const result = await staffService.transferStaff({
        source_center_id: centerId,
        destination_center_id: destination,
        staff_ids: [...selected],
      });
      if (!result.status) throw new Error(result.message || "Could not transfer staff.");
      toast.success(result.message || "Staff transferred.");
      onClose();
      onTransferred();
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || "Could not transfer staff.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b px-5 py-5 pr-12 text-left sm:px-6">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <DialogTitle>Transfer staff</DialogTitle>
              <DialogDescription className="mt-1">
                Move staff from {sourceName || "the current center"} to another center.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={transfer} className="flex min-h-0 flex-col">
          <div className="min-h-0 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            <div className="space-y-1.5">
              <label htmlFor="transfer-destination" className="text-sm font-medium">
                Destination center
              </label>
              <select
                id="transfer-destination"
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                required
                disabled={saving || !destinations.length}
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              >
                <option value="">{destinations.length ? "Select a center" : "No other linked centers"}</option>
                {destinations.map((center) => (
                  <option key={center.id} value={center.id}>{center.name}</option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                aria-label="Search staff by name or email"
                placeholder="Search by name or email"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                disabled={saving}
                className="h-10 pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2" aria-live="polite">
                <Badge variant="outline">{search.trim() ? `${visibleRows.length} of ${rows.length}` : rows.length} Total</Badge>
                <Badge>{selected.size} selected</Badge>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={loading || saving || !unselectedVisible.length || !remainingSlots}
                onClick={selectVisible}
              >
                Staff left {Math.min(unselectedVisible.length, remainingSlots)} 
              </Button>
            </div>

            {!!selectedRows.length && (
              <div className="flex max-h-24 flex-wrap items-center gap-2 overflow-y-auto rounded-lg bg-muted/50 p-2">
                {selectedRows.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    className="inline-flex max-w-full items-center gap-1 rounded-full border bg-background px-2 py-1 text-xs hover:border-primary"
                    disabled={saving}
                    onClick={() => togglePerson(String(person.id))}
                    aria-label={`Deselect ${person.name || person.email || "staff member"}`}
                  >
                    <span className="truncate">{person.name || person.email || "Staff"}</span>
                    <X className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </button>
                ))}
                <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={() => setSelected(new Set())}>
                  Clear all
                </Button>
              </div>
            )}

            {!remainingSlots && <p className="text-xs text-muted-foreground">Maximum {TRANSFER_LIMIT} staff per transfer.</p>}

            {loading ? (
              <p role="status" className="flex items-center gap-2 rounded-xl border p-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading staff…
              </p>
            ) : loadError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4">
                <p role="alert" className="text-sm text-destructive">{loadError}</p>
                <Button type="button" size="sm" variant="outline" onClick={() => setRetryCount((count) => count + 1)}>
                  Retry
                </Button>
              </div>
            ) : !visibleRows.length ? (
              <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">
                {rows.length ? "No staff match your search." : "No staff are assigned to this center."}
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {visibleRows.map((person) => {
                  const id = String(person.id);
                  const checked = selected.has(id);
                  const status = (person.status || "").toUpperCase();
                  const statusLabel = { ACTIVE: "Active", "IN-ACTIVE": "Inactive", PENDING: "Pending" }[status];
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={checked}
                      disabled={saving || (!checked && !remainingSlots)}
                      onClick={() => togglePerson(id)}
                      className={cn(
                        "flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60",
                        checked ? "border-primary bg-primary/5" : "bg-card hover:border-primary/50 hover:bg-muted/40",
                      )}
                    >
                      <Avatar className="h-9 w-9 shrink-0">
                        <AvatarImage src={avatarUrl(person.imageUrl)} alt="" className="object-cover" />
                        <AvatarFallback className="bg-primary/10 text-xs text-primary">{initials(person.name)}</AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{person.name || "Unnamed staff"}</span>
                        <span className="block truncate text-xs text-muted-foreground">{person.email || "No email"}</span>
                        {statusLabel && (
                          <span className={cn("mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium", {
                            ACTIVE: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                            "IN-ACTIVE": "bg-muted text-muted-foreground",
                            PENDING: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                          }[status])}>
                            {statusLabel}
                          </span>
                        )}
                      </span>
                      <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded border", checked && "border-primary bg-primary text-primary-foreground")}>
                        {checked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4 sm:px-6">
            <p className="text-xs text-muted-foreground">Existing records stay at the current center.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={saving || loading || !!loadError || !hasDestination || !selected.size}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <ArrowRight className="mr-2 h-4 w-4" aria-hidden="true" />}
                {saving ? "Transferring…" : selected.size ? `Transfer ${selected.size} staff` : "Transfer staff"}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}