import { hasSuperAdminRole } from "./global-role.mjs";
import { getHomeHref, HOME_HREF_PROFILE_COLUMNS } from "./home-href.mjs";
import { authLink, localPath } from "../school/onboarding.mjs";

export function portalLoginHref(path) {
  return authLink("login", localPath(path, "/home"));
}

export async function resolveHomeHref(client, user, isCurrent = () => true) {
  if (await hasSuperAdminRole(client, user.id)) return isCurrent() ? "/admin" : null;
  if (!isCurrent()) return null;
  const { data, error } = await client.from("profiles")
    .select(HOME_HREF_PROFILE_COLUMNS).eq("id", user.id).maybeSingle();
  if (!isCurrent()) return null;
  if (error) throw error;
  // Explicit root fallback prevents /home -> /home loops for missing profiles.
  return getHomeHref(data, "/");
}

// Shared verified-login lifecycle. Every auth event invalidates pending work,
// even when a refresh keeps the same user ID. Never await RPC inside the Auth
// callback (Supabase lock); schedule it after the callback has returned.
export function watchPortalAccess(client, publish, resolve = async () => null) {
  let active = true;
  let generation = 0;
  let timer;
  function check() {
    if (!active) return;
    const version = ++generation;
    const current = () => active && version === generation;
    publish({ status: "checking" });
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const { data, error } = await client.auth.getUser();
        if (!current()) return;
        if (error || !data?.user) {
          publish({ status: "denied" });
          return;
        }
        const href = await resolve(client, data.user, current);
        if (current()) publish({ status: "allowed", userId: data.user.id, href });
      } catch {
        if (current()) publish({ status: "error" });
      }
    }, 0);
  }
  const { data: { subscription } } = client.auth.onAuthStateChange(check);
  check();
  return () => { active = false; generation++; clearTimeout(timer); subscription.unsubscribe(); };
}
