/** Replace profile placeholders once, without interpreting replacement values as templates. */
export function formatWhatsAppMessage(template, profile = {}) {
  return String(template ?? "").replace(/::([^:\r\n]+)::/g, (_match, field) => {
    const key = field.trim().toLowerCase();
    if (!Object.hasOwn(profile, key)) return "";
    const value = profile[key];
    return ["string", "number", "boolean"].includes(typeof value) ? String(value) : "";
  });
}
