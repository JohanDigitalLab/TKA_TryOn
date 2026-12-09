import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const css = readFileSync(new URL("../src/app/m/(game)/game.css", import.meta.url), "utf8");
const arena = readFileSync(new URL("../src/components/student/fightboss/BossFightArena.jsx", import.meta.url), "utf8");
const map = readFileSync(new URL("../src/components/student/mapadventure/MapAdventure.jsx", import.meta.url), "utf8");

function rule(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start > -1, `aturan hilang: ${selector}`);
  return css.slice(start, css.indexOf("}", start));
}

test("game.css: jarak Petualangan Peta dan Boss Fight sesuai permintaan (12px; arena 24px)", () => {
  for (const scope of [".mapadventure-scope", ".fightboss-scope"]) {
    const main = rule(`.m-game ${scope} > main`);
    assert.match(main, /padding-top: 12px/);
    assert.match(main, /padding-bottom: 12px/);
    assert.match(rule(`.m-game ${scope} > main > div.relative > header`), /margin-bottom: 12px/);
  }
  assert.match(rule('.m-game .fightboss-scope section[aria-label="Arena pertarungan"]'), /margin-top: 24px/);
});

test("selektor game.css masih cocok dengan struktur komponen web", () => {
  // main langsung di bawah elemen scope, lalu div.relative berisi header (bukan header di dalam dialog).
  assert.match(arena, /className=\{theme === "dark" \? "fightboss-scope dark" : "fightboss-scope"\}[\s\S]{0,40}<main className="relative /);
  assert.match(arena, /<div className="relative mx-auto max-w-4xl">[\s\S]*?<header className="mb-8 /);
  assert.match(arena, /aria-label="Arena pertarungan"/);
  assert.match(map, /<div className=\{`mapadventure-scope [^`]*`\}>\s*<main className="relative /);
  assert.match(map, /<div className="relative mx-auto max-w-4xl">\s*<DashboardBreadcrumb current="Petualangan Peta" \/>\s*<header className="mb-8 /);
});
