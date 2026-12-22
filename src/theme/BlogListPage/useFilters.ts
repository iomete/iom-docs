import { useCallback, useEffect, useMemo, useState } from "react";
import { useHistory, useLocation } from "@docusaurus/router";

export interface Filters {
  topic: string;
  format: string;
  series: string;
  q: string;
}

export type View = "grid" | "list";

const EMPTY: Filters = { topic: "", format: "", series: "", q: "" };
const KEYS = Object.keys(EMPTY) as (keyof Filters)[];
const VIEW_KEY = "iom-blog-view";

function parse(search: string): Filters {
  const params = new URLSearchParams(search);
  const filters = { ...EMPTY };
  KEYS.forEach((key) => {
    filters[key] = params.get(key) ?? "";
  });
  return filters;
}

/**
 * Filter state for the blog index, kept in the query string so a filtered
 * view can be shared or linked to (the series cards do exactly that).
 *
 * The page is statically rendered without filters, so the URL is only read
 * after mount; reading it during the first render would break hydration.
 */
export function useFilters() {
  const location = useLocation();
  const history = useHistory();
  const [mounted, setMounted] = useState(false);
  const [view, setViewState] = useState<View>("grid");

  useEffect(() => {
    setMounted(true);
    try {
      if (window.localStorage.getItem(VIEW_KEY) === "list") setViewState("list");
    } catch {
      // Storage can be blocked; the default view is fine.
    }
  }, []);

  const filters = useMemo(
    () => (mounted ? parse(location.search) : EMPTY),
    [mounted, location.search]
  );

  const setFilters = useCallback(
    (patch: Partial<Filters>) => {
      const next = { ...parse(location.search), ...patch };
      const params = new URLSearchParams(location.search);
      KEYS.forEach((key) => {
        if (next[key]) params.set(key, next[key]);
        else params.delete(key);
      });
      const search = params.toString();
      history.replace({ ...location, search: search ? `?${search}` : "" });
    },
    [history, location]
  );

  const clear = useCallback(() => setFilters(EMPTY), [setFilters]);

  const setView = useCallback((next: View) => {
    setViewState(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // See above.
    }
  }, []);

  const active = KEYS.some((key) => filters[key] !== "");

  return { filters, setFilters, clear, active, view, setView };
}
