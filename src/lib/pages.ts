export type PageId = "practice" | "concept" | "guide" | "checks";

export const PAGE_ROUTES: Record<PageId, string> = {
  practice: "#/practice",
  concept: "#/concept",
  guide: "#/guide",
  checks: "#/checks",
};

export function pageFromHash(hash: string): PageId {
  const route = hash.replace(/^#\/?/, "").split(/[/?]/)[0];
  if (route === "concept" || route === "guide" || route === "checks") {
    return route;
  }
  return "practice";
}
