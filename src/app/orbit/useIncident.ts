import { useEffect, useState } from "react";
import { decodeIncident, type Incident } from "./incident";

export function useIncident(enabled = true) {
  const [data, setData] = useState<Incident>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch("/orbit-data/incident.gz.b64", { credentials: location.port === "4193" ? "same-origin" : "omit", signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error("Replay unavailable");
        return r.text();
      })
      .then(decodeIncident)
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [enabled]);
  return { data, failed };
}
