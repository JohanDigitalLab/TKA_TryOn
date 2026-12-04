function validScore(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const score = Number(value);
  return Number.isFinite(score) ? Math.max(0, score) : null;
}

function competencyScore(row) {
  // Only explicit score fields count as measurements, never answer counters.
  // An empty/invalid primary field must not fall through to another alias.
  for (const key of ["score", "average_score", "percentage"]) {
    if (Object.hasOwn(row, key)) return validScore(row[key]);
  }
  return null;
}

export function calculateSummaryScore({ competency = [] }) {
  const scores = competency.map(competencyScore);
  if (!scores.some((score) => score !== null)) return null;
  // Every topic row is in the denominator, including empty/invalid scores.
  // Divide before summing to avoid overflow for large finite scores.
  return scores.reduce((average, score) => average + (score ?? 0) / scores.length, 0);
}
