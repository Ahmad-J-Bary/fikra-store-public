/** Canonical customer order page for sharing and bookmarks. */
export function orderTrackUrl(orderNo: string): string {
  const path = `/account/orders/${encodeURIComponent(orderNo)}`;
  if (typeof window !== "undefined") return `${window.location.origin}${path}`;
  return path;
}