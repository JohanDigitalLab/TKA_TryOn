// Unified student UX from b86823f; subscription is not a portal authorization gate.
export const HOME_HREF_PROFILE_COLUMNS =
  "is_subscribed, account_type, is_managed, school_id";

export function getHomeHref(profile, fallback = "/home") {
  if (!profile) return fallback || "/home";
  const type = String(profile.account_type || "").toUpperCase();
  // Subscription never diverts admins or school staff into a student dashboard.
  if (type === "ADMIN") return "/admin";
  if (type === "SCHOOL") return "/school";
  if (type === "STUDENT") {
    return "/student";
  }
  return fallback || "/home";
}
