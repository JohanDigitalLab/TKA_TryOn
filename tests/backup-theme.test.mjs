import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const replacements = {
  "bg-slate-50": ["bg-background"],
  "text-slate-600": ["text-ink-secondary"],
  "text-slate-800": ["text-ink-body"],
  "border-amber-200": ["border-warning-line"],
  "bg-amber-50": ["bg-warning-soft"],
  "text-amber-800": ["text-warning-ink"],
  "text-slate-950": ["text-ink"],
  "text-slate-900": ["text-ink"],
  "border-slate-200": ["border-line"],
  "bg-white": ["bg-surface"],
  "text-slate-500": ["text-ink-muted"],
  "divide-slate-100": ["divide-line-subtle"],
  "border-blue-200": ["border-accent-line"],
  "text-blue-700": ["text-accent-ink"],
  "bg-blue-50": ["bg-accent-soft"],
  "border-slate-300": ["border-line-strong"],
  "bg-blue-700": ["bg-primary"],
  "bg-blue-800": ["bg-primary-hover"],
  "text-white": ["text-on-primary", "text-on-inverse"],
  "ring-blue-200": ["ring-accent-line"],
  "bg-slate-950/50": ["bg-inverse-deep/50"],
  "from-blue-700": ["from-primary"],
  "to-indigo-600": ["to-primary-hover"],
  "shadow-blue-200": ["shadow-accent-line"],
  "from-blue-800": ["from-primary-hover"],
  "to-indigo-700": ["to-primary"],
  "border-blue-300": ["border-accent-line"],
  "bg-slate-200": ["bg-surface-strong"],
  "outline-blue-700": ["outline-accent"],
  "text-slate-700": ["text-ink-body"],
  "bg-slate-900": ["bg-inverse"],
  "text-blue-200": ["text-inverse-accent"],
  "text-slate-300": ["text-inverse-muted"],
  "text-slate-200": ["text-inverse-muted"],
  "text-blue-400": ["text-inherit"],
};
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = (values) => new RegExp(`(?<![\\w-])(?:${values.sort((a, b) => b.length - a.length).map(escape).join("|")})(?![\\w/-])`, "g");
const oldColors = pattern(Object.keys(replacements));
const newColors = pattern([...new Set(Object.values(replacements).flat())]);
const manifest = [
  ["src/app/school/page copy.js", 40],
  ["src/app/student/page copy.js", 48],
  ["src/app/subscription/page copy.js", 18],
  ["src/app/mstudent/page copy.js", 0],
];

function assertColorOnly(before, after, count) {
  const original = [...before.matchAll(oldColors)];
  const migrated = [...after.matchAll(newColors)];
  assert.equal(original.length, count, "HEAD legacy occurrence count");
  assert.equal(migrated.length, count, "semantic occurrence count");
  let index = 0;
  const expected = before.replace(oldColors, (old) => {
    const next = migrated[index++][0];
    assert.ok(replacements[old].includes(next), `${old} cannot become ${next}`);
    return next;
  });
  // Exact UTF-8 byte equality: no whitespace, line-ending, text, link, logic,
  // import or structure normalization. Only the allowlisted color substitutions.
  assert.deepEqual(Buffer.from(after), Buffer.from(expected));
}

for (const [path, count] of manifest) {
  test(`backup color-only bytes vs git HEAD: ${path} (${count})`, () => {
    // Apply Git's checkout filters to HEAD, just as Git did for the worktree.
    // This preserves Windows CRLF without hiding edits through EOL normalization.
    const before = execFileSync("git", ["cat-file", "--filters", `HEAD:${path}`], { cwd: root, encoding: "utf8", maxBuffer: 1024 * 1024 });
    assertColorOnly(before, read(path), count);
  });

  test(`backup has no legacy colors and uses owner tokens: ${path}`, () => {
    const source = read(path);
    assert.doesNotMatch(source, /#[\da-f]{3,8}\b|\b(?:bg|text|border(?:-[trblxy])?|divide|ring|from|via|to|shadow|outline|fill|stroke)-(?:slate|gray|zinc|neutral|stone|blue|indigo|cyan|teal|sky|red|green|emerald|lime|yellow|orange|amber|violet|purple|pink|rose|fuchsia)-\d+|\b(?:bg|text|border)-(?:white|black)\b/i);
    const css = read("src/app/globals.css");
    for (const [color] of source.matchAll(newColors)) {
      const token = color.replace(/^(?:bg|text|border|divide|ring|from|to|shadow|outline)-/, "").replace(/\/\d+$/, "");
      if (token !== "inherit") assert.ok(css.includes(`--color-${token}:`), `${color} must resolve to an existing owner token`);
    }
  });
}

test("preservation guard rejects text, link, whitespace and unrecognized color changes", () => {
  const before = '<a href="/student" className="bg-blue-700 text-white">Mulai</a>\r\n';
  const after = '<a href="/student" className="bg-primary text-on-primary">Mulai</a>\r\n';
  assertColorOnly(before, after, 2);
  for (const mutated of [after.replace("Mulai", "Lanjut"), after.replace("/student", "/school"), after.replace("\r\n", "\n"), after.replace("bg-primary", "bg-accent")]) {
    assert.throws(() => assertColorOnly(before, mutated, 2));
  }
});

for (const [path] of manifest.slice(0, 3)) {
  test(`primary background retains dark on-primary pairing: ${path}`, () => {
    const source = read(path);
    const primaryStrings = [...source.matchAll(/"([^"\r\n]*\bbg-primary\b[^"\r\n]*)"/g)];
    assert.ok(primaryStrings.length > 0);
    for (const [, classes] of primaryStrings) {
      assert.match(classes, /\btext-on-primary\b/);
      assert.doesNotMatch(classes, /\btext-(?:on-inverse|ink|ink-muted|accent-ink)\b/);
    }
  });
}

test("subscription fixed inverse branch preserves foreground, muted and accent pairs", () => {
  const source = read("src/app/subscription/page copy.js");
  assert.match(source, /"rounded-xl border-line-strong bg-inverse text-on-inverse"/);
  assert.match(source, /plan\.tone === "blue" \? "text-accent-ink" : "text-inverse-accent"/);
  assert.match(source, /plan\.tone === "blue" \? "text-ink-muted" : "text-inverse-muted"/);
  assert.match(source, /plan\.tone === "blue" \? "text-ink-secondary" : "text-inverse-muted"/);
  assert.match(source, /className="font-bold text-inherit" aria-hidden="true"/);
  assert.match(source, /"bg-primary text-on-primary hover:bg-primary-hover" : "bg-surface text-ink hover:bg-accent-soft"/);
});

test("profile gradient retains primary foreground pairing in normal and hover states", () => {
  const source = read("src/app/student/page copy.js");
  assert.match(source, /from-primary to-primary-hover[^"\r\n]*text-on-primary[^"\r\n]*hover:from-primary-hover hover:to-primary/);
});

test("primary and inverse pairs meet normal-text contrast in both themes", () => {
  const css = read("src/app/globals.css");
  const parse = (block) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map(([, token, value]) => [token, value]));
  const light = parse(css.match(/:root\s*\{([^}]+)\}/)[1]);
  const dark = { ...light, ...parse(css.match(/:root\[data-theme="dark"\]\s*\{([^}]+)\}/)[1]) };
  const luminance = (hex) => hex.slice(1).match(/../g).map((value) => parseInt(value, 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  for (const tokens of [light, dark]) {
    for (const [background, foreground] of [["primary", "on-primary"], ["primary-hover", "on-primary"], ["inverse", "on-inverse"], ["inverse", "inverse-muted"], ["inverse", "inverse-accent"]]) {
      const values = [luminance(tokens[background]), luminance(tokens[foreground])].sort((a, b) => b - a);
      assert.ok((values[0] + 0.05) / (values[1] + 0.05) >= 4.5, `${background}/${foreground}`);
    }
  }
});
