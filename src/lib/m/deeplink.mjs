// Ubah URL deep link (https://tka.temansiswa.com/m/... atau tka://m/...) menjadi path /m aman.
const HOSTS = new Set(["tka.temansiswa.com"]);

export function resolveDeepLink(url) {
  if (typeof url !== "string" || !url) return null;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  let path;
  if (parsed.protocol === "https:") {
    if (!HOSTS.has(parsed.hostname)) return null;
    path = parsed.pathname;
  } else if (parsed.protocol === "tka:") {
    path = `/${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, "") || "/";
  } else {
    return null;
  }
  if (path !== "/m" && !path.startsWith("/m/")) return null;
  if (path.includes("..") || path.includes("//")) return null;
  return `${path}${parsed.search}`;
}