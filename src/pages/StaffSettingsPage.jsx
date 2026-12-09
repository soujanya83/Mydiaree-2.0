import { StaffTransferDialog } from "@/components/staff/StaffTransferDialog";
import { useCallback, useRef, useState, useEffect } from "react";
import {
  Plus,
  Search,
  Pencil,
  Filter,
  Users,
  Shield,
  ChevronDown,
  Check,
  Mail,
  Phone,
  Briefcase,
  User,
  Loader2,
  CalendarClock,
  DoorOpen,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { PageLoader } from "@/components/common/PageLoader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CentreSelect } from "@/components/common/CentreSelect";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { staffService } from "@/services/admin/staffService";
import { AddStaffModal } from "@/components/staff/AddStaffModal";
import {
  AssignStaffCenterAdminDialog,
  EditCenterAdminDialog,
} from "@/components/staff/CenterAdminDialogs";
import { useCentreStore } from "@/stores/centreStore";
import { useRoomStore } from "@/stores/roomStore";
import { Pagination } from "@/components/common/Pagination";
import { StatusConfirmationModal } from "@/components/common/StatusConfirmationModal";
import { usePermissions } from "@/hooks/usePermissions";
import { ACTION_PERMISSIONS } from "@/constants/permissionMap";
import { IMG_BASE_API } from "../api/imageapi";

const STAFF_SETTINGS_FILTERS_KEY = "staff-settings-filters";

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatExpiry(iso) {
  if (!iso) return null;

  const d = new Date(String(iso).replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return iso;

  return d.toLocaleString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function getWifiAccessUntil(staffMember) {
  return staffMember?.wifi_access_until || staffMember?.wifi_access_untill || null;
}

export default function StaffSettingsPage() {
  const { centres: storeCenters, activeCentreId, setActiveCentre } =
    useCentreStore();
  const { rooms, fetchRooms } = useRoomStore();
  const { can, isSuperadmin, isCenteradmin } = usePermissions();
  const perms = ACTION_PERMISSIONS.staffSettings;

  const [staff, setStaff] = useState([]);
  const [userTypeFilter, setUserTypeFilter] = useState("Staff");
  const [loading, setLoading] = useState(true);

  const [centerId, setCenterId] = useState(() => {
    if (typeof window === "undefined") return "";

    try {
      const saved = window.localStorage.getItem(STAFF_SETTINGS_FILTERS_KEY);
      if (saved) return JSON.parse(saved).centerId || "";
    } catch (e) {
      console.error("Failed to load centerId from localStorage:", e);
    }

    return "";
  });

  const [roomId, setRoomId] = useState(() => {
    if (typeof window === "undefined") return "all";

    try {
      const saved = window.localStorage.getItem(STAFF_SETTINGS_FILTERS_KEY);
      if (saved) return JSON.parse(saved).roomId || "all";
    } catch (e) {
      console.error("Failed to load roomId from localStorage:", e);
    }

    return "all";
  });

  const [statusFilter, setStatusFilter] = useState(() => {
    if (typeof window === "undefined") return "Active";

    try {
      const saved = window.localStorage.getItem(STAFF_SETTINGS_FILTERS_KEY);
      if (saved) return JSON.parse(saved).statusFilter || "Active";
    } catch (e) {
      console.error("Failed to load statusFilter from localStorage:", e);
    }

    return "Active";
  });

  const [query, setQuery] = useState(() => {
    if (typeof window === "undefined") return "";

    try {
      const saved = window.localStorage.getItem(STAFF_SETTINGS_FILTERS_KEY);
      if (saved) return JSON.parse(saved).query || "";
    } catch (e) {
      console.error("Failed to load query from localStorage:", e);
    }

    return "";
  });

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    from: null,
    to: null,
    per_page: 12,
  });

  const searchTimerRef = useRef(null);
  const [modal, setModal] = useState({ open: false, initial: null });
  const [accessUpdatingId, setAccessUpdatingId] = useState(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);
  const [statusConfirm, setStatusConfirm] = useState(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [assignAdminOpen, setAssignAdminOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      window.localStorage.setItem(
        STAFF_SETTINGS_FILTERS_KEY,
        JSON.stringify({ centerId, roomId, statusFilter, query }),
      );
    } catch (e) {
      console.error("Failed to save filters to localStorage:", e);
    }
  }, [centerId, roomId, statusFilter, query]);

  const ACCESS_OPTIONS = [
    { label: "1 Hour", value: 1 },
    { label: "4 Hours", value: 4 },
    { label: "8 Hours", value: 8 },
    { label: "1 Week", value: 168 },
    { label: "30 Days", value: 720 },
    { label: "1 Year", value: 8760 },
  ];

  const mapStaffMember = (s) => ({
    ...s,
    avatar: s.imageUrl
      ? s.imageUrl.startsWith("http")
        ? s.imageUrl
        : `${IMG_BASE_API}${s.imageUrl}`
      : "",
    contact: s.contactNo || "",
    active: s.status === "ACTIVE",
  });

  const fetchStaff = useCallback(
    async (
      cId,
      search = "",
      pg = 1,
      selectedRoomId = "all",
      selectedStatus = "Active",
      selectedUserType = "Staff",
    ) => {
      if (!cId) return;

      setLoading(true);

      try {
        const res = await staffService.getStaffSettings({
          center_id: cId,
          search,
          page: pg,
          per_page: 12,
          roomid: selectedRoomId !== "all" ? selectedRoomId : undefined,
          status: selectedStatus !== "all" ? selectedStatus : undefined,
          user_type: selectedUserType,
        });

        if (res.status && res.data) {
          const staffData = res.data.staff;
          const staffList = staffData?.data || staffData || [];

          setStaff((staffList || []).map(mapStaffMember));
          setPagination(
            res.pagination || {
              current_page: staffData?.current_page || 1,
              last_page: staffData?.last_page || 1,
              total: staffData?.total || 0,
              from: staffData?.from,
              to: staffData?.to,
              per_page: staffData?.per_page || 12,
            },
          );
        } else {
          setStaff([]);
          toast.error(res.message || "Failed to load staff");
        }
      } catch (error) {
        toast.error("An error occurred while loading settings");
        console.error(error);
        setStaff([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!centerId && storeCenters.length > 0) {
      setCenterId(storeCenters[0].id);
    }
  }, [storeCenters, centerId]);

  useEffect(() => {
    if (activeCentreId && activeCentreId !== centerId) {
      setCenterId(activeCentreId);
    }
  }, [activeCentreId, centerId]);

  useEffect(() => {
    if (centerId) fetchRooms(centerId);
  }, [centerId, fetchRooms]);

  useEffect(() => {
    if (centerId) {
      fetchStaff(centerId, query, page, roomId, statusFilter, userTypeFilter);
    } else {
      setLoading(false);
    }
  }, [
    centerId,
    query,
    roomId,
    statusFilter,
    userTypeFilter,
    page,
    fetchStaff,
  ]);

  const handleSearchChange = (value) => {
    setQuery(value);
    setPage(1);

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    searchTimerRef.current = setTimeout(() => {
      fetchStaff(centerId, value, 1, roomId, statusFilter, userTypeFilter);
    }, 400);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const handleRoomChange = (newRoomId) => {
    setRoomId(newRoomId);
    setPage(1);
  };

  const handleStatusFilterChange = (newStatus) => {
    setStatusFilter(newStatus);
    setPage(1);
  };

  const handleUserTypeFilterChange = (newUserType) => {
    setUserTypeFilter(newUserType);
    setPage(1);
  };

  const totalPages = pagination.last_page || 1;

  const handleSave = async (data) => {
    try {
      const formData = new FormData();
      formData.append("center_id", centerId);

      if (data.id) formData.append("id", data.id);

      formData.append("name", data.name);
      formData.append("email", data.email);
      formData.append("contactNo", data.contact);
      formData.append("gender", data.gender || "");

      if (data.password) formData.append("password", data.password);
      if (data.avatarFile) formData.append("imageUrl", data.avatarFile);

      const res = data.id
        ? await staffService.updateStaff(formData)
        : await staffService.createStaff(formData);

      if (res.status) {
        toast.success(
          res.message || `Staff ${data.id ? "updated" : "added"} successfully`,
        );
        setModal({ open: false, initial: null });
        await fetchStaff(
          centerId,
          query,
          page,
          roomId,
          statusFilter,
          userTypeFilter,
        );
        return true;
      }

      toast.error(res.message || "Validation failed");
      throw res;
    } catch (error) {
      const res = error?.response?.data || error;
      toast.error(res.message || "Failed to save staff");
      throw res;
    }
  };

  const updateAccess = async (staffMember, opt) => {
    const userId = staffMember.userid || staffMember.id;
    const action = opt ? "grant" : "revoke";
    const formData = new FormData();

    formData.append("user_id", userId);
    formData.append("action", action);
    if (opt) formData.append("hours", opt.value);

    setAccessUpdatingId(staffMember.id);

    try {
      const res = await staffService.updateWifiAccess(formData);

      if (res.status) {
        const updatedStaff = mapStaffMember(res.data);

        setStaff((arr) =>
          arr.map((s) =>
            s.id === staffMember.id || s.userid === userId
              ? { ...s, ...updatedStaff }
              : s,
          ),
        );

        toast.success(
          res.message ||
            (opt
              ? "Staff access granted successfully"
              : "Staff access revoked successfully"),
        );
      } else {
        toast.error(res.message || "Failed to update staff access");
      }
    } catch (error) {
      const res = error?.response?.data || error;
      toast.error(res.message || "Failed to update staff access");
      console.error(error);
    } finally {
      setAccessUpdatingId(null);
    }
  };

  const toggleActive = async () => {
    if (!statusConfirm) return;

    const id = statusConfirm.id;
    setStatusUpdatingId(id);

    try {
      const res = await staffService.updateStaffStatus(id);

      if (res.status) {
        setStaff((arr) =>
          arr.map((s) =>
            s.id === id
              ? { ...s, active: res.data?.user_status === "ACTIVE" }
              : s,
          ),
        );
        toast.success(res.message || "User status updated successfully.");
        setStatusConfirm(null);
      } else {
        toast.error(res.message || "Failed to update status");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to update status");
      console.error("Failed to update status:", error);
    } finally {
      setStatusUpdatingId(null);
    }
  };

  const refreshCurrentList = async () => {
    await fetchStaff(centerId, query, page, roomId, statusFilter, userTypeFilter);
  };

  return (
    <div className="space-y-6">
      {transferOpen && centerId && (isSuperadmin || isCenteradmin) && (
        <StaffTransferDialog key={centerId} centerId={centerId} centres={storeCenters}
          onClose={() => setTransferOpen(false)}
          onTransferred={() => {
            setPage(1);
            fetchStaff(centerId, query, 1, roomId, statusFilter, userTypeFilter);
          }}
        />
      )}
      <PageHeader
        title={
          <span className="bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            Staff Settings
          </span>
        }
        description="Manage staff accounts and access for each center"
        breadcrumbs={[
          { label: "Settings", to: "/settings" },
          { label: "Staff Settings" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CentreSelect
              icon={null}
              triggerClassName="h-10 gap-2 rounded-xl bg-card/60 backdrop-blur border-border/60 shadow-sm font-medium w-[200px]"
            />

            {(isSuperadmin || isCenteradmin) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" className="h-10 gap-2 rounded-xl" disabled={!centerId}>
                    Actions
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setAssignAdminOpen(true)}>Assign as Admin</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setTransferOpen(true)}>Transfer Staff</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {can(perms.add) && (
              <Button
                onClick={() => setModal({ open: true, initial: null })}
                className="h-10 gap-2 rounded-xl font-semibold shadow-md shadow-primary/20"
              >
                <Plus className="h-4 w-4" />
                Add Staff
              </Button>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-border/60 bg-card/60 text-primary shadow-sm backdrop-blur">
          <Filter className="h-5 w-5" />
        </div>

        <div className="relative min-w-[220px] max-w-md flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
          <Input
            value={query}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search staff and admins…"
            className="h-11 rounded-2xl border-border/60 bg-card/60 pl-10 backdrop-blur shadow-sm focus-visible:ring-primary/20 transition-all font-medium"
          />
        </div>

        <Select value={roomId} onValueChange={handleRoomChange}>
          <SelectTrigger className="h-11 w-56 rounded-2xl border-border/60 bg-card/60 shadow-sm backdrop-blur">
            <DoorOpen className="mr-2 h-4 w-4 text-muted-foreground/70" />
            <SelectValue placeholder="All Rooms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Rooms</SelectItem>
            {rooms
              .filter((room) => String(room.centerid) === String(centerId))
              .map((room) => (
                <SelectItem key={room.id} value={String(room.id)}>
                  {room.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>

        {(isSuperadmin || isCenteradmin) && (
          <Select
            value={userTypeFilter}
            onValueChange={handleUserTypeFilterChange}
          >
            <SelectTrigger className="h-11 w-44 rounded-2xl border-border/60 bg-card/60 shadow-sm backdrop-blur">
              <Users className="mr-2 h-4 w-4 text-muted-foreground/70" />
              <SelectValue placeholder="User type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Users</SelectItem>
              <SelectItem value="Staff">Staff</SelectItem>
              <SelectItem value="Centeradmin">Admin</SelectItem>
            </SelectContent>
          </Select>
        )}

        <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
          <SelectTrigger className="h-11 w-44 rounded-2xl border-border/60 bg-card/60 shadow-sm backdrop-blur">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Active">Active</SelectItem>
            <SelectItem value="In-Active">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <PageLoader label="Loading staff…" />
      ) : staff.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/60 bg-card/40 py-24 text-center backdrop-blur">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-sm ring-1 ring-primary/20">
            <Users className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold tracking-tight text-foreground">
            No Users Found
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {query
              ? "Try adjusting your search filters."
              : "There are no users for the selected role and filters in this center."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {staff.map((s) => {
              const isCenterAdmin = s.userType === "Centeradmin";
              const hasAccess = Number(s.wifi_status) === 1;
              const isUpdatingAccess = accessUpdatingId === s.id;
              const isAdmin = s.admin === "1";
              const wifiAccessUntil = getWifiAccessUntil(s);

              return (
                <div
                  key={s.id}
                  className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border p-6 shadow-sm backdrop-blur transition-all hover:-translate-y-1 hover:shadow-xl ${
                    isCenterAdmin
                      ? "border-violet-500/40 bg-violet-500/[0.07] hover:border-violet-500/70 hover:shadow-violet-500/10"
                      : "border-border/60 bg-card/60 hover:border-primary/30 hover:shadow-primary/10"
                  }`}
                >
                  <div
                    className="absolute inset-0 -z-10 opacity-60"
                    style={{
                      background: isCenterAdmin
                        ? "radial-gradient(circle at top right, rgb(139 92 246 / 14%), transparent 60%)"
                        : "radial-gradient(circle at top right, color-mix(in oklab, var(--primary) 8%, transparent), transparent 60%)",
                    }}
                  />

                  <div className="relative z-10 mb-4 flex items-start justify-between">
                    <div className="flex flex-col gap-1.5">
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          isCenterAdmin
                            ? "bg-violet-500/15 text-violet-700 dark:text-violet-300"
                            : "bg-secondary/50 text-secondary-foreground"
                        }`}
                      >
                        <Briefcase className="h-3 w-3" />
                        {isCenterAdmin
                          ? "Admin"
                          : isAdmin
                            ? "Admin"
                            : s.title || "Staff"}
                      </div>

                      {!isCenterAdmin &&
                        (s.active ? (
                          <div className="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-success">
                            <span className="h-1.5 w-1.5 rounded-full bg-success" />
                            Active
                          </div>
                        ) : (
                          <div className="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground" />
                            Inactive
                          </div>
                        ))}
                    </div>

                    {isCenterAdmin ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-violet-500/15 px-3 py-1.5 text-xs font-bold text-violet-700 shadow-sm dark:text-violet-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Admin
                      </span>
                    ) : can(perms.edit) ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            disabled={isUpdatingAccess}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm transition-all hover:scale-105 active:scale-95 ${
                              hasAccess
                                ? "bg-success/15 text-success hover:bg-success/25"
                                : "bg-destructive/10 text-destructive hover:bg-destructive/20"
                            }`}
                          >
                            {isUpdatingAccess ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Shield className="h-3.5 w-3.5" />
                            )}
                            {hasAccess ? "Access" : "No Access"}
                            <ChevronDown className="h-3 w-3" />
                          </button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent
                          align="end"
                          className="w-40 rounded-xl"
                        >
                          {hasAccess && wifiAccessUntil && (
                            <div className="border-b border-border/60 px-2 py-2 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <CalendarClock className="h-3 w-3 shrink-0" />
                                <span>Expires</span>
                              </div>
                              <div className="mt-1 normal-case tracking-normal text-foreground">
                                {formatExpiry(wifiAccessUntil)}
                              </div>
                            </div>
                          )}

                          {ACCESS_OPTIONS.map((opt) => (
                            <DropdownMenuItem
                              key={opt.value}
                              onClick={() => updateAccess(s, opt)}
                              className="cursor-pointer font-medium"
                            >
                              Grant for {opt.label}
                            </DropdownMenuItem>
                          ))}

                          {hasAccess && (
                            <DropdownMenuItem
                              onClick={() => updateAccess(s, null)}
                              className="cursor-pointer font-bold text-destructive"
                            >
                              Revoke Access
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold shadow-sm ${
                          hasAccess
                            ? "bg-success/15 text-success"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        <Shield className="h-3.5 w-3.5" />
                        {hasAccess ? "Access" : "No Access"}
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 flex flex-grow flex-col items-center text-center">
                    <div className="group relative mb-4 transition-transform duration-300 group-hover:scale-105">
                      <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-primary/40 to-indigo-500/40 opacity-70 blur-md" />
                      <Avatar className="relative h-20 w-20 border-2 border-background shadow-md">
                        <AvatarImage
                          src={s.avatar}
                          alt={s.name}
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
                          {getInitials(s.name)}
                        </AvatarFallback>
                      </Avatar>
                    </div>

                    <h3 className="line-clamp-1 text-lg font-bold tracking-tight text-foreground">
                      {s.name}
                    </h3>

                    <div className="mt-3 w-full space-y-2 text-sm">
                      <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-background/40 px-3 py-1.5 text-muted-foreground">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                        <span className="truncate text-xs font-medium">
                          {s.email}
                        </span>
                      </div>

                      <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-background/40 px-3 py-1.5 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                        <span className="truncate text-xs font-medium">
                          {s.contact || "No Contact"}
                        </span>
                      </div>

                      <div className="flex w-full items-center justify-center gap-2 rounded-lg bg-background/40 px-3 py-1.5 text-muted-foreground">
                        <User className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                        <span className="truncate text-xs font-medium capitalize">
                          {s.gender?.toLowerCase() || "Not Specified"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {can(perms.edit) &&
                    (isCenterAdmin ? (
                      <div className="relative z-10 mt-6 flex items-center justify-between border-t border-violet-500/20 pt-4">
                        <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">
                          Admin account
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingAdmin(s)}
                          title="Edit shared Admin account details"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-700 transition-colors hover:bg-violet-500/25 dark:text-violet-300"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="relative z-10 mt-6 flex items-center justify-between gap-2 border-t border-border/50 pt-4">
                        <button
                          type="button"
                          onClick={() => setStatusConfirm(s)}
                          disabled={statusUpdatingId === s.id}
                          title={s.active ? "Deactivate Staff" : "Activate Staff"}
                          className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-all hover:scale-105 active:scale-95 ${
                            s.active
                              ? "border-success/30 bg-success/10 text-success hover:bg-success/20"
                              : "border-muted-foreground/30 bg-muted text-muted-foreground hover:bg-muted-foreground/20"
                          } ${
                            statusUpdatingId === s.id
                              ? "pointer-events-none opacity-70"
                              : ""
                          }`}
                        >
                          {statusUpdatingId === s.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {s.active ? "Active" : "Inactive"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setModal({ open: true, initial: s })}
                          title="Edit Staff"
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors hover:bg-primary/20 active:scale-95"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={pagination.current_page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            className="mt-6"
          />
        </>
      )}

      <AssignStaffCenterAdminDialog
        centerId={centerId}
        open={assignAdminOpen}
        onOpenChange={setAssignAdminOpen}
        onAssigned={refreshCurrentList}
      />

      <EditCenterAdminDialog
        centerId={centerId}
        admin={editingAdmin}
        onOpenChange={setEditingAdmin}
        onSaved={refreshCurrentList}
      />

      <AddStaffModal
        open={modal.open}
        onOpenChange={(isOpen) =>
          setModal((current) => ({ ...current, open: isOpen }))
        }
        initial={modal.initial}
        onSave={handleSave}
      />

      <StatusConfirmationModal
        open={Boolean(statusConfirm)}
        onClose={() => !statusUpdatingId && setStatusConfirm(null)}
        onConfirm={toggleActive}
        isLoading={Boolean(statusUpdatingId)}
        name={statusConfirm?.name || ""}
        isCurrentlyActive={statusConfirm?.active === true}
      />
    </div>
  );
}