import { useEffect, useState } from "react";

/**
 * The app can be served from the root (its own domain) or from a sub-path
 * (GitHub Pages serves this project at /SokeriID/). `BASE_URL` is what Vite
 * substituted at build time, trailing slash included; the router works in
 * app-relative routes and translates at the edges.
 */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function toHref(route: string, base: string = BASE): string {
  return base + route;
}

export function toRoute(pathname: string, base: string = BASE): string {
  if (base && (pathname === base || pathname.startsWith(`${base}/`))) {
    return pathname.slice(base.length) || "/";
  }
  return pathname;
}

export function navigate(to: string): void {
  const href = toHref(to);
  if (window.location.pathname + window.location.search === href) return;
  window.history.pushState({}, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "auto" });
}

export function useRoute(): string {
  const [path, setPath] = useState(() => toRoute(window.location.pathname));
  useEffect(() => {
    const onPop = () => setPath(toRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  return path;
}
