import assert from "node:assert/strict";
import test from "node:test";
import {
  activityStreak,
  attemptHref,
  buildActivityDays,
  buildSubjectReview,
  buildSubjectScores,
  mergeResultAttempts,
  distinctScores,
  groupHistoryByDay,
  levelFromScore,
  pickActiveAttempt,
  resolveLevel,
  weakTopicPerSubject,
  weakTopics,
  weakTopicsWithFallback,
} from "../src/lib/m/student-data.mjs";

const subjects = [
  { subject_code: "MAT", name: "Matematika" },
  { subject_code: "BIN", name: "B. Indonesia" },
  { subject_code: "FIS", name: "Fisika" },
];
const competency = [
  { subject: "MAT", theme: "Aljabar", topic: "Persamaan Kuadrat", competency_level: "KURANG", score: 40, no_of_questions: 15, correct_answers: 6 },
  { subject: "MAT", theme: "Aljabar", topic: "Fungsi", competency_level: "CUKUP", score: 70, no_of_questions: 10, correct_answers: 7 },
  { subject: "MAT", theme: "Geometri", topic: "Bangun Datar", competency_level: "KUAT", score: 100, no_of_questions: 12, correct_answers: 12 },
  { subject: "BIN", theme: "Teks", topic: "Ide Pokok", competency_level: "KURANG", score: 20 },
];

test("levelFromScore meniru get_competency_level (80/60) sebagai cadangan", () => {
  assert.equal(levelFromScore(null), "NA");
  assert.equal(levelFromScore(80), "KUAT");
  assert.equal(levelFromScore(79.9), "CUKUP");
  assert.equal(levelFromScore(60), "CUKUP");
  assert.equal(levelFromScore(59), "KURANG");
  assert.equal(levelFromScore(0), "KURANG");
  assert.equal(levelFromScore(-1), "NA");
});

test("resolveLevel memakai hasil RPC yang valid, selain itu cadangan", () => {
  assert.equal(resolveLevel("kuat", "KURANG"), "KUAT");
  assert.equal(resolveLevel("CUKUP", "NA"), "CUKUP");
  assert.equal(resolveLevel("???", "KURANG"), "KURANG");
  assert.equal(resolveLevel(undefined, "NA"), "NA");
});

test("distinctScores unik, terurut, hanya bilangan", () => {
  assert.deepEqual(distinctScores([70, null, 70, 55, NaN, undefined, 90]), [55, 70, 90]);
  assert.deepEqual(distinctScores(null), []);
});

test("weakTopicPerSubject satu topik terlemah per mapel", () => {
  const rows = [
    ...competency,
    { subject: "MAT", theme: "Geometri", topic: "Sudut", competency_level: "KURANG", score: 10 },
  ];
  const list = weakTopicPerSubject({ subjects, competency: rows });
  assert.deepEqual(list.map((item) => [item.subjectName, item.label]), [
    ["B. Indonesia", "Teks - Ide Pokok"],
    ["Matematika", "Geometri - Sudut"],
  ]);
  assert.deepEqual(weakTopicPerSubject({ subjects, competency: [] }), []);
});

test("weakTopicPerSubject fallback per mapel: KURANG dulu, NA hanya untuk mapel tanpa KURANG", () => {
  // MAT punya KURANG -> tetap KURANG terlemahnya; BIN hanya NA -> satu NA; FIS tanpa baris -> lewat.
  const mixed = [
    { subject: "MAT", theme: "Aljabar", topic: "Persamaan Kuadrat", competency_level: "KURANG", score: 40 },
    { subject: "MAT", theme: "Statistika", topic: "Diagram", competency_level: "NA", score: null },
    { subject: "BIN", theme: "Teks", topic: "Gagasan", competency_level: "NA", score: null },
    { subject: "BIN", theme: "Teks", topic: "Simpulan", competency_level: "NA", score: null },
  ];
  const list = weakTopicPerSubject({ subjects, competency: mixed });
  assert.deepEqual(list.map((item) => [item.subjectName, item.label, item.level]), [
    ["B. Indonesia", "Teks - Gagasan", "NA"],
    ["Matematika", "Aljabar - Persamaan Kuadrat", "KURANG"],
  ]);
  // Semua KURANG nol -> tiap mapel menyumbang satu topik NA.
  const none = [
    { subject: "FIS", theme: "Listrik", topic: "Arus", competency_level: "NA", score: null },
    { subject: "MAT", theme: "Geometri", topic: "Bangun Ruang", competency_level: "KUAT", score: 90 },
    { subject: "BIN", theme: "Teks", topic: "Gagasan", competency_level: "NA", score: null },
  ];
  assert.deepEqual(weakTopicPerSubject({ subjects, competency: none }).map((i) => [i.subjectName, i.label]), [
    ["B. Indonesia", "Teks - Gagasan"],
    ["Fisika", "Listrik - Arus"],
  ]);
  assert.deepEqual(weakTopicPerSubject({ subjects, competency: [{ subject: "MAT", theme: "A", topic: "B", competency_level: "CUKUP", score: 65 }] }), []);
});

test("weakTopicsWithFallback: KURANG dulu, disusul NA hingga maksimal limit per mapel", () => {
  const rows = [
    { subject: "MAT", theme: "Aljabar", topic: "Persamaan Kuadrat", competency_level: "KURANG", score: 40 },
    { subject: "MAT", theme: "Geometri", topic: "Bangun Datar", competency_level: "NA", score: null },
    { subject: "MAT", theme: "Geometri", topic: "Sudut", competency_level: "NA", score: null },
    { subject: "MAT", theme: "Statistika", topic: "Diagram", competency_level: "KUAT", score: 95 },
    { subject: "BIN", theme: "Teks", topic: "Ide Pokok", competency_level: "NA", score: null },
  ];
  const mat = weakTopicsWithFallback({ subjects, competency: rows, subjectCode: "MAT" });
  assert.deepEqual(mat.map((item) => item.label), ["Aljabar - Persamaan Kuadrat", "Geometri - Bangun Datar", "Geometri - Sudut"]);
  assert.deepEqual(mat.map((item) => item.level), ["KURANG", "NA", "NA"]);
  // 4 KURANG >= limit? tetap semua; dengan limit 3 hanya tiga terlemah KURANG.
  const many = Array.from({ length: 6 }, (_, i) => ({ subject: "MAT", theme: "T", topic: `P${i}`, competency_level: "KURANG", score: 10 + i }));
  assert.equal(weakTopicsWithFallback({ subjects, competency: many }).length, 6, "tidak menambah NA saat KURANG sudah >= 5");
  // Batas "maksimal 5" berlaku untuk top-up NA, bukan total baris.
  assert.equal(weakTopicsWithFallback({ subjects, competency: rows, naLimit: 1 }).length, 2);
  assert.equal(weakTopicsWithFallback({ subjects, competency: rows, naLimit: 0 }).length, 1);
  // Tanpa apa-2 yang memenuhi -> kosong.
  assert.deepEqual(weakTopicsWithFallback({ subjects, competency: [], subjectCode: "FIS" }), []);
});

test("buildActivityDays default 10 hari", () => {
  assert.equal(buildActivityDays([], new Date(2026, 11, 9)).length, 10);
});

test("buildSubjectScores satu kotak per mapel", () => {
  const boxes = buildSubjectScores({ subjects, competency });
  assert.deepEqual(boxes.map((box) => box.name), ["B. Indonesia", "Fisika", "Matematika"]);
  assert.equal(boxes.find((box) => box.code === "MAT").score, 70);
  assert.equal(boxes.find((box) => box.code === "FIS").level, "NA");
  assert.equal(boxes.find((box) => box.code === "FIS").score, null);
});

test("weakTopics hanya KURANG, berlabel Tema - Topik, terlemah dulu", () => {
  const all = weakTopics({ subjects, competency });
  assert.deepEqual(all.map((item) => item.label), ["Teks - Ide Pokok", "Aljabar - Persamaan Kuadrat"]);
  assert.equal(all[0].subjectName, "B. Indonesia");
  assert.equal(weakTopics({ subjects, competency, subjectCode: "MAT" }).length, 1);
});

test("buildActivityDays dan activityStreak", () => {
  const now = new Date(2026, 11, 9, 10);
  const attempts = [
    { started_at: new Date(2026, 11, 9, 8).toISOString() },
    { started_at: new Date(2026, 11, 8, 20).toISOString() },
    { started_at: new Date(2026, 11, 6, 9).toISOString() },
  ];
  const days = buildActivityDays(attempts, now, 14);
  assert.equal(days.length, 14);
  assert.equal(days.at(-1).today, true);
  assert.equal(days.at(-1).active, true);
  assert.equal(activityStreak(days), 2);
  const idle = buildActivityDays([{ started_at: new Date(2026, 11, 8, 20).toISOString() }], now, 14);
  assert.equal(activityStreak(idle), 1);
});

test("pickActiveAttempt memilih sesi aktif terbaru (termasuk game) berdasarkan waktu", () => {
  const picked = pickActiveAttempt([
    { attempt_id: "g", attempt_type: "GAMIFICATION", started_at: "2026-12-09T10:00:00Z" },
    { attempt_id: "a", attempt_type: "EXERCISE", started_at: "2026-12-08T10:00:00Z" },
    { attempt_id: "b", attempt_type: "TRYOUT", started_at: "2026-12-09T09:00:00Z" },
  ]);
  assert.equal(picked.attempt_id, "g");
  assert.equal(pickActiveAttempt([]), null);
});

test("attemptHref merutekan sesi game ke layar game, sesi ujian ke m/ujian", () => {
  assert.equal(attemptHref({ attempt_id: "a b" }), "/m/ujian?attemptId=a%20b");
  assert.equal(attemptHref({ attempt_id: "x", attempt_type: "TRYOUT" }), "/m/ujian?attemptId=x");
  assert.equal(attemptHref({ attempt_id: "x", attempt_type: "EXERCISE" }), "/m/ujian?attemptId=x");
  assert.equal(attemptHref({ attempt_id: "x", attempt_type: "ASSIGNMENT" }), "/m/ujian?attemptId=x");
  assert.equal(attemptHref({ attempt_type: "GAMIFICATION", gamification_app: "BOSSFIGHT" }), "/m/boss");
  assert.equal(attemptHref({ attempt_type: "GAMIFICATION", gamification_app: "VirtualPet" }), "/m/sahabat");
  assert.equal(attemptHref({ attempt_type: "GAMIFICATION", app: "mapadventure" }), "/m/peta");
  // Game tak dikenal tetap punya tujuan aman.
  assert.equal(attemptHref({ attempt_type: "GAMIFICATION" }), "/m/aktivitas");
});

test("mergeResultAttempts menggabungkan bucket v2 dan mempertahankan attempts datar v1", () => {
  assert.deepEqual(mergeResultAttempts(null), []);
  assert.deepEqual(mergeResultAttempts({ attempts: [{ attempt_id: "a" }] }), [{ attempt_id: "a" }]);
  const merged = mergeResultAttempts({
    tryouts: [{ attempt_id: "t", attempt_type: "TRYOUT" }],
    exercises: [{ attempt_id: "e", attempt_type: "EXERCISE" }, { attempt_id: "g", attempt_type: "ASSIGNMENT" }],
    gamifications: [{ attempt_id: "m", attempt_type: "GAMIFICATION" }],
  });
  assert.deepEqual(merged.map((item) => item.attempt_id), ["t", "e", "g", "m"]);
  // buildSubjectReview menerima hasil gabungan tanpa perubahan kontrak.
  const review = buildSubjectReview(
    { subjects, competency, attempts: merged.map((item) => ({ ...item, subject_name: "Matematika", submitted_at: "2026-11-04T00:00:00Z" })) },
    "MAT",
  );
  assert.ok(review.tryout.length + review.exam.length >= 1);
});

test("buildSubjectReview memisahkan deret simulasi dan latihan+tugas", () => {
  const attempts = [
    { attempt_id: "1", subject_name: "Matematika", attempt_type: "TRYOUT", score: 60, submitted_at: "2026-11-01T00:00:00Z" },
    { attempt_id: "2", subject_name: "Matematika", attempt_type: "EXERCISE", score: 70, submitted_at: "2026-11-02T00:00:00Z" },
    { attempt_id: "3", subject_name: "Matematika", attempt_type: "ASSIGNMENT", score: 90, submitted_at: "2026-11-03T00:00:00Z" },
    { attempt_id: "4", subject_name: "Fisika", attempt_type: "TRYOUT", score: 10, submitted_at: "2026-11-03T00:00:00Z" },
  ];
  const review = buildSubjectReview({ subjects, attempts, competency }, "MAT");
  assert.equal(review.name, "Matematika");
  assert.deepEqual(review.tryout.map((p) => p.score), [60]);
  assert.deepEqual(review.exam.map((p) => p.score), [70, 90]);
  assert.deepEqual(review.themes.map((theme) => theme.title), ["Aljabar", "Geometri"]);
  assert.equal(review.themes[0].topics.length, 2);
  // Topik membawa kunci sesi latihan (subject/theme/topic) agar tombol Latihan Soal bisa memulai topik yang tepat.
  assert.deepEqual(
    { subject: review.themes[0].topics[0].subject, theme: review.themes[0].topics[0].theme, topic: review.themes[0].topics[0].topic },
    { subject: "MAT", theme: "Aljabar", topic: "Fungsi" },
  );
  assert.equal(buildSubjectReview({ subjects, attempts, competency }, "XXX"), null);
});

test("groupHistoryByDay memberi judul Hari ini/Kemarin", () => {
  const now = new Date(2026, 11, 9, 12);
  const groups = groupHistoryByDay(
    [
      { attempt_id: "1", started_at: new Date(2026, 11, 9, 9).toISOString() },
      { attempt_id: "2", started_at: new Date(2026, 11, 8, 9).toISOString() },
      { attempt_id: "3", started_at: new Date(2026, 11, 8, 7).toISOString() },
    ],
    now,
  );
  assert.deepEqual(groups.map((group) => group.title), ["Hari ini", "Kemarin"]);
  assert.equal(groups[1].rows.length, 2);
});
