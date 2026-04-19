// Node 22+ exposes global localStorage/sessionStorage via the experimental
// Web Storage API. Without --localstorage-file these globals exist but are
// non-functional, causing "localStorage.getItem is not a function" errors
// during SSR. Removing them restores correct SSR guard behavior.
export function register() {
  if (typeof globalThis !== "undefined" && typeof window === "undefined") {
    // @ts-ignore
    delete globalThis.localStorage;
    // @ts-ignore
    delete globalThis.sessionStorage;
  }
}
