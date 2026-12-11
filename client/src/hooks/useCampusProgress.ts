import { useCallback, useEffect, useRef, useState } from "react";
import {
  CAMPUS_PROGRESS_KEY,
  parseProgress,
  mergeProgress,
  serializeProgress,
  toggleProgress,
  type ProgressState,
} from "../lib/progress";

export const CAMPUS_PROGRESS_EVENT = "secure-t:progress-updated";

function readLocal(): ProgressState {
  if (typeof window === "undefined") return {};
  try {
    return parseProgress(window.localStorage.getItem(CAMPUS_PROGRESS_KEY));
  } catch {
    return {};
  }
}

export function useCampusProgress() {
  const [state, setState] = useState<ProgressState>(readLocal);
  const latest = useRef(state);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === CAMPUS_PROGRESS_KEY || event.key === null) {
        latest.current = parseProgress(event.newValue);
        setState(latest.current);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback((next: ProgressState) => {
    latest.current = next;
    setState(next);
    let persisted = true;
    try {
      window.localStorage.setItem(CAMPUS_PROGRESS_KEY, serializeProgress(next));
    } catch {
      persisted = false; // Keep session state even if storage is blocked.
    }
    window.dispatchEvent(new CustomEvent(CAMPUS_PROGRESS_EVENT, { detail: next }));
    return persisted;
  }, []);

  const toggle = useCallback(
    (slug: string, item: string, done: boolean) => {
      save(toggleProgress(latest.current, slug, item, done));
    },
    [save],
  );

  const merge = useCallback((incoming: ProgressState) => save(mergeProgress(latest.current, incoming)), [save]);

  return { state, save, toggle, merge };
}
