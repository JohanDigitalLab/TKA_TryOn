// Shared, pure presentation helpers. All blocking issues remain in issues for server guards.
export function summarizeWyogapIssues(issues = []) {
  const groups = new Map();
  for (const issue of issues) {
    const key = JSON.stringify([issue.code || "SOURCE_INVALID", issue.field || "", issue.expected ?? "", issue.message]);
    if (!groups.has(key)) groups.set(key, { key, code: issue.code || "SOURCE_INVALID", kind: issue.code === "ACADEMIC_MISSING" ? "completion" : "error", field: issue.field, expected: issue.expected, message: issue.message, solution: issue.solution || "Perbaiki nilai pada lokasi sumber lalu unggah ulang workbook.", locations: [] });
    groups.get(key).locations.push({ sheet: issue.sheet, row: issue.row, source: issue.source, chosen: issue.chosen });
  }
  return [...groups.values()].map(group => {
    const unique = [...new Map(group.locations.map(l => [JSON.stringify([l.sheet, l.row]), l])).values()];
    const samples = [...new Set(unique.map(l => l.sheet))].slice(0, 3).map(sheet => {
      const rows = unique.filter(l => l.sheet === sheet).map(l => l.row).sort((a, b) => a - b);
      return `${sheet}: baris ${rows[0]}${rows.length > 1 ? `–${rows.at(-1)}` : ""}`;
    });
    return { ...group, affectedCount: unique.length, sample: samples.join("; ") };
  });
}

// UI actions are deliberate choices, never filename guesses. Clearing resets dependents.
export function changeWyogapMapping(previous, field, value, subjects) {
  if (field === "subject_code") {
    const subject = subjects.find(s => s.code === value);
    return subject ? { subject_code: subject.code, education_level_id: subject.level, grade: subject.grade } : { subject_code: "", education_level_id: "", grade: "" };
  }
  if (field === "education_level_id") return { education_level_id: value, subject_code: "", grade: "" };
  return { ...previous, grade: value };
}
