import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { centerService } from "@/services/admin/centerService";

export function AdminPicker({ centerId, selected, onChange, disabled = false }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState("Loading admins…");

  useEffect(() => {
    let current = true;
    setResults([]);
    setMessage("Loading admins…");
    const timer = setTimeout(async () => {
      try {
        const response = await centerService.searchCenterAdmins(centerId ?? undefined, search);
        if (current) {
          setResults(response.data || []);
          setMessage("No eligible admins found.");
        }
      } catch {
        if (current) setMessage("Could not load admins.");
      }
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [centerId, search]);

  return (
    <fieldset className="space-y-2 rounded-xl border p-4" disabled={disabled}>
      <legend className="px-1 font-semibold">Select existing admins</legend>
      <Input value={search} onChange={(event) => setSearch(event.target.value)}
        aria-label="Search admins" placeholder="Search by name or email" />
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((admin) => <button type="button" key={admin.id} className="rounded border px-2"
            aria-label={`Deselect ${admin.name}`}
            onClick={() => onChange(selected.filter((item) => item.id !== admin.id))}>{admin.name} ×</button>)}
        </div>
      )}
      <div className="max-h-48 space-y-2 overflow-auto">
        {!results.length && <p className="text-sm text-muted-foreground">{message}</p>}
        {results.map((admin) => (
          <label key={admin.id} className="flex cursor-pointer items-start gap-2 rounded-lg border p-2">
            <input type="checkbox" checked={selected.some((item) => item.id === admin.id)}
              onChange={(event) => onChange(event.target.checked ? [...selected, admin] : selected.filter((item) => item.id !== admin.id))} />
            <span>
              <span className="block font-medium">{admin.name}</span>
              <span className="text-sm text-muted-foreground">{admin.email}</span>
              {(admin.center_names || []).map((name) => <span key={name} className="ml-2 rounded-full bg-muted px-2 text-xs">{name}</span>)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}