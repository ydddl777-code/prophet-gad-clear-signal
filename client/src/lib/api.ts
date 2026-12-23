// Where the browser sends its requests to the Clear Signal server.
//
// The live site (pgcs.ai) uses /api, which Vercel passes to the live server.
// A preview build (a branch on Vercel) uses /preview-api instead, which
// vercel.json passes to a separate preview server on the VPS, so new server
// features can be tried without touching the live one.
declare const __CS_PREVIEW__: boolean;

const PREVIEW = typeof __CS_PREVIEW__ !== "undefined" && __CS_PREVIEW__;

export function apiUrl(path: string): string {
  return PREVIEW ? path.replace(/^\/api\//, "/preview-api/") : path;
}
