import { useEffect, useState } from "react";
import { CentreSelect } from "@/components/common/CentreSelect";
import { useCentreStore } from "@/stores/centreStore";
import { getFormOptions } from "@/services/admin/formOptionsService";

export default function ReEnrollmentFormPage() {
  const centerId = useCentreStore((state) => state.activeCentreId);
  return <div className="space-y-4">
    <h1 className="text-2xl font-bold">Re-Enrollment Form</h1>
    <CentreSelect />
    {centerId ? <FormLink key={centerId} centerId={centerId} /> : <p>Select a center to continue.</p>}
  </div>;
}

function FormLink({ centerId }) {
  const [result, setResult] = useState({ url: null, message: "Loading form…" });
  useEffect(() => {
    let current = true;
    getFormOptions(centerId).then((options) => {
      if (current) setResult({ url: options[0]?.url, message: "No form available for this center." });
    }).catch(() => {
      if (current) setResult({ url: null, message: "Could not open the form for this center." });
    });
    return () => { current = false; };
  }, [centerId]);
  return result.url ? <a className="inline-flex rounded-lg bg-primary px-4 py-2 text-primary-foreground"
    href={result.url}>Open Re-Enrollment Form</a> : <p>{result.message}</p>;
}