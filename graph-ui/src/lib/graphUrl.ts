/* Shareable graph-view URL contract: /?project=<name> */

const PROJECT_PARAM = "project";

/** Read the project name from the current URL, if present. */
export function projectFromUrl(): string | null {
  const p = new URLSearchParams(window.location.search).get(PROJECT_PARAM);
  return p && p.trim() !== "" ? p : null;
}

/** Reflect the currently viewed graph project in the URL (null clears it). */
export function syncProjectUrl(project: string | null): void {
  const url = new URL(window.location.href);
  if (project) url.searchParams.set(PROJECT_PARAM, project);
  else url.searchParams.delete(PROJECT_PARAM);
  window.history.replaceState(null, "", url);
}

/** Build the absolute direct-access URL for a project's graph view. */
export function graphUrlFor(project: string): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set(PROJECT_PARAM, project);
  return url.toString();
}
