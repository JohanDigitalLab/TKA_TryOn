// Workspace versions before the header upgrade may omit the raw status.
// Never infer a draft when effective_status is missing or contradicts it.
export function canEditAssignment(assignment, workspace, now) {
  if (!Number.isFinite(now)) return false;
  if (!assignment || assignment.effective_status !== "DRAFT") return false;
  if (assignment.status != null && assignment.status !== "DRAFT") return false;
  if (workspace.students?.some(student => student.assigned)) return false;
  const value = assignment.due_at;
  const deadline = typeof value === "string"
    ? Date.parse(/(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}+07:00`)
    : NaN;
  return Number.isFinite(deadline) && deadline > now;
}

export function assignmentEditor(workspace, id, now) {
  const assignment = workspace.assignments.find(row => row.assignment_id === id);
  if (!assignment) throw new Error("Tugas tidak ditemukan. Muat ulang daftar tugas.");
  const editable = canEditAssignment(assignment, workspace, now);
  const subjects = [...workspace.subjects];
  if (!subjects.some(subject => subject.code === assignment.subject)) {
    subjects.push({ code: assignment.subject, name: assignment.subject_name || assignment.subject });
  }
  return {
    data: { ...workspace, subjects },
    editing: editable ? { id, updated_at: assignment.updated_at } : null,
    form: {
      title: assignment.title,
      subject: assignment.subject,
      question_count: assignment.question_count,
      due_at: assignment.due_at,
      type: assignment.type,
    },
    config: (workspace.config || []).map(row => ({ ...row })),
    questions: (workspace.selected_questions || []).map(row => ({ ...row })),
  };
}
