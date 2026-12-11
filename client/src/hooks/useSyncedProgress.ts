import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import { CAMPUS_PROGRESS_KEY, parseProgress, type ProgressState } from "@/lib/progress";
import { useCampusProgress } from "./useCampusProgress";

function localState(): ProgressState {
  if (typeof window === "undefined") return {};
  try {
    return parseProgress(window.localStorage.getItem(CAMPUS_PROGRESS_KEY));
  } catch {
    return {};
  }
}

/**
 * Progress lives in localStorage for guests. When a session exists it also
 * lives in the server database, and both copies are merged on load.
 */
export function useSyncedProgress() {
  const { user } = useAuth();
  const { state, save, toggle } = useCampusProgress();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setSyncing(true);
    setError("");

    api
      .progress()
      .then(async ({ items }) => {
        if (cancelled) return;
        const merged: ProgressState = { ...localState(), ...items };
        save(merged);
        const pending = Object.fromEntries(
          Object.entries(merged).filter(([id]) => items[id] !== true),
        );
        if (Object.keys(pending).length > 0) {
          await api.saveProgress(pending);
        }
      })
      .catch(() => {
        if (!cancelled) setError("No se pudo cargar el progreso del servidor.");
      })
      .finally(() => {
        if (!cancelled) setSyncing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, save]);

  const toggleSynced = useCallback(
    (slug: string, item: string, done: boolean) => {
      toggle(slug, item, done);
      if (!user) return;
      void api.saveProgress({ [`${slug}/${item}`]: done }).catch(() => {
        setError("No se pudo guardar el cambio en el servidor.");
      });
    },
    [toggle, user],
  );

  return { state, save, toggle: toggleSynced, syncing, error };
}
