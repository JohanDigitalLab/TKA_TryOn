import assert from "node:assert/strict";
import test from "node:test";
import {
  adaptQuestion,
  feedMessage,
  isFainted,
  itemsForTab,
  levelProgress,
  needsAttention,
  rewardLines,
  speciesMeta,
  statusMeta,
  totalItems,
} from "../src/lib/m/pet.mjs";

test("statusMeta memakai label web dan fallback normal", () => {
  assert.equal(statusMeta("sick").label, "Sedang kurang sehat");
  assert.equal(statusMeta("hungry_thirsty").label, "Butuh perhatian");
  assert.equal(statusMeta("fainted").label, "Pingsan, perlu penyelamatan");
  assert.equal(statusMeta("tidak-dikenal").label, "Nyaman & tenang");
});

test("isFainted dan needsAttention", () => {
  assert.equal(isFainted({ status: "normal", hunger: 0, hydration: 50 }), true);
  assert.equal(isFainted({ status: "fainted", hunger: 5, hydration: 5 }), true);
  assert.equal(isFainted(null), false);
  assert.equal(needsAttention({ status: "happy", hunger: 90, hydration: 90 }), false);
  assert.equal(needsAttention({ status: "normal", hunger: 60, hydration: 60 }), false);
  assert.equal(needsAttention({ status: "hungry_thirsty", hunger: 30, hydration: 30 }), true);
  assert.equal(needsAttention({ status: "sick", hunger: 10, hydration: 10 }), true);
  assert.equal(needsAttention(null), false);
});

test("levelProgress 10 XP per level", () => {
  assert.deepEqual(levelProgress(27), { level: 2, into: 7, of: 10 });
  assert.deepEqual(levelProgress(-5), { level: 0, into: 0, of: 10 });
  assert.deepEqual(levelProgress(undefined), { level: 0, into: 0, of: 10 });
});

test("inventori: total dan filter tab", () => {
  const inventory = { water: 2, rice: 1, apple: 3, vitamin: 0 };
  assert.equal(totalItems(inventory), 6);
  assert.equal(totalItems(null), 0);
  assert.equal(itemsForTab("Semua item", inventory).length, 6);
  assert.deepEqual(itemsForTab("Makan & minum", inventory).map((item) => [item.id, item.count]), [["water", 2], ["rice", 1]]);
  assert.deepEqual(itemsForTab("Snack", inventory).map((item) => item.id), ["apple", "donut", "cake"]);
  assert.deepEqual(itemsForTab("Perawatan", inventory).map((item) => item.id), ["vitamin"]);
});

test("feedMessage dan speciesMeta", () => {
  assert.equal(feedMessage("water"), "Air segar diberikan — +30 Minum");
  assert.equal(feedMessage("zzz"), "");
  assert.equal(speciesMeta("cat").name, "Kucing Oranye");
  assert.equal(speciesMeta("x").id, "capybara");
});

test("adaptQuestion cocok dengan bentuk ExamQuestion", () => {
  const adapted = adaptQuestion({
    id: "q1",
    type: "PGK_KATEGORI",
    text: "T",
    stimulus: { title: "Judul", content_text: "Bacaan", file_url: "/x.png" },
    category_items: [{ item_number: 1, item_text: "a", category_label: "Benar/Salah" }],
  });
  assert.equal(adapted.type, "PGK_KATEGORI");
  assert.equal(adapted.stimulus, "Bacaan");
  assert.equal(adapted.stimulusImage, "/x.png");
  assert.deepEqual(adapted.categoryOptions, ["Benar", "Salah"]);
  assert.deepEqual(adapted.options, []);
  assert.equal(adaptQuestion({ id: "q2", type: "aneh" }).type, "PG_TUNGGAL");
});

test("rewardLines hanya yang bernilai positif", () => {
  assert.deepEqual(rewardLines({ water: 1, rice: 1, hunger: 0, pet_xp: 1, profile_xp: 1 }), ["Air +1", "Nasi +1", "XP sahabat +1", "XP profil +1"]);
  assert.deepEqual(rewardLines(null), []);
});
