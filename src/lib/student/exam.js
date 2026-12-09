export function formatTime(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(
    safe % 60
  ).padStart(2, "0")}`;
}

export function getExamConfig() {
  try {
    return JSON.parse(sessionStorage.getItem("tryout-exam-config") || "{}");
  } catch {
    return {};
  }
}

export function normalizeSubjects(config) {
  const subjects = Array.isArray(config.subjects)
    ? config.subjects
    : [config.subject || config.mataPelajaran || "Matematika"];

  return subjects.map((item) => String(item).trim()).filter(Boolean);
}

export function normalizeGrade(config) {
  const raw = config.grade ?? config.kelas ?? config.level;
  const text = String(raw || "").toLowerCase();

  if (text.includes("sma") || text.includes("ma") || text === "12") {
    return 12;
  }

  if (text.includes("smp") || text.includes("mts") || text === "9") {
    return 9;
  }

  if (text.includes("sd") || text.includes("mi") || text === "6") {
    return 6;
  }

  const number = Number(raw);
  return [6, 9, 12].includes(number) ? number : 6;
}

export function normalizeType(type) {
  const value = String(type || "").toUpperCase();

  if (value === "PGK_MA") return "PGK_MA";
  if (value === "PGK_KATEGORI") return "PGK_KATEGORI";

  return "PG_TUNGGAL";
}

export function normalizePayload(payload) {
  if (!payload || typeof payload !== "object") {
    return { option_codes: [], category_answers: {} };
  }

  return {
    option_codes: Array.isArray(payload.option_codes)
      ? payload.option_codes
      : [],
    category_answers:
      payload.category_answers &&
      typeof payload.category_answers === "object"
        ? payload.category_answers
        : {},
  };
}

export function hasAnswer(payload, type, totalItems = 0) {
  const answer = normalizePayload(payload);

  if (type === "PGK_KATEGORI") {
    const filled = Object.values(answer.category_answers).filter(Boolean).length;
    const total = Number(totalItems) || 0;
    return total > 0 ? filled >= total : filled > 0;
  }

  return answer.option_codes.length > 0;
}

export function getTypeLabel(type) {
  if (type === "PGK_MA") return "Pilihan Ganda Kompleks";
  if (type === "PGK_KATEGORI") return "Pilihan Ganda Kategori";
  return "Pilihan Ganda Tunggal";
}

export function getCategoryOptions(items = []) {
  const values = [];

  const pushSplit = (raw) => {
    String(raw ?? "")
      .split(/\s*[/|;]\s*/)
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => values.push(part));
  };

  items.forEach((item) => {
    if (Array.isArray(item?.category_options) && item.category_options.length > 0) {
      item.category_options.forEach(pushSplit);
    } else if (item?.category_label) {
      pushSplit(item.category_label);
    }
  });

  return [...new Set(values)];
}

export function getSimulationResults() {
  try {
    return JSON.parse(
      sessionStorage.getItem("tryout-simulation-results") || "[]"
    );
  } catch {
    return [];
  }
}
