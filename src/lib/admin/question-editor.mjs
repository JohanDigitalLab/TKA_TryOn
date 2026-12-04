import { metadataPayload, validateEstimate } from "./question-metadata.mjs";

export function currentVersion(question) {
  const versions = [...(question?.question_versions || [])];

  // The admin workspace reviews the latest revision, not just the published one.
  return versions.sort((a, b) => b.version_number - a.version_number)[0] || null;
}

export function getQuestionText(question) {
  return currentVersion(question)?.question_text || "";
}

export function createEditorData(question, version) {
  const stimulus = version?.question_stimuli || null;

  return {
    theme: question?.theme || "",
    topic: question?.topic || "",
    clue: version?.clue || "",
    estimate_minutes: version?.estimate_minutes ?? "",
    instruction: version?.instruction || "",
    question_text: version?.question_text || "",
    explanation: version?.explanation || "",

    stimulus: {
      enabled: !!stimulus,
      stimulus_type: stimulus?.stimulus_type || "TEKS",
      title: stimulus?.title || "",
      content_text: stimulus?.content_text || "",
      file_url: stimulus?.file_url || "",
      media_description: stimulus?.media_description || "",
      source_reference: stimulus?.source_reference || "",
      usage_rights: stimulus?.usage_rights || "ORISINAL",
    },

    options: (version?.question_options || [])
      .slice()
      .sort((a, b) => a.option_order - b.option_order)
      .map((option) => ({
        option_code: option.option_code || "",
        option_text: option.option_text || "",
        is_correct: !!option.is_correct,
        explanation: option.explanation || "",
      })),

    category_items: (version?.question_category_items || [])
      .slice()
      .sort((a, b) => a.item_number - b.item_number)
      .map((item) => ({
        item_text: item.item_text || "",
        category_label: item.category_label || "BENAR / SALAH",
        correct_category: item.correct_category || "BENAR",
        explanation: item.explanation || "",
      })),
  };
}

export function normalizeEditorPayload(form, questionType) {
  return {
    ...metadataPayload(form),
    instruction: form.instruction.trim(),
    question_text: form.question_text.trim(),
    explanation: form.explanation.trim(),

    stimulus: form.stimulus.enabled
      ? {
          enabled: true,
          stimulus_type: form.stimulus.stimulus_type,
          title: form.stimulus.title.trim(),
          content_text: form.stimulus.content_text.trim(),
          file_url: form.stimulus.file_url.trim(),
          media_description: form.stimulus.media_description.trim(),
          source_reference: form.stimulus.source_reference.trim(),
          usage_rights: form.stimulus.usage_rights,
        }
      : null,

    options:
      questionType === "PGK_KATEGORI"
        ? []
        : form.options.map((option, index) => ({
            option_code:
              option.option_code.trim() || String.fromCharCode(65 + index),
            option_text: option.option_text.trim(),
            is_correct: !!option.is_correct,
            explanation: option.explanation.trim(),
          })),

    category_items:
      questionType === "PGK_KATEGORI"
        ? form.category_items.map((item) => ({
            item_text: item.item_text.trim(),
            category_label: item.category_label.trim() || "BENAR / SALAH",
            correct_category: item.correct_category,
            explanation: item.explanation.trim(),
          }))
        : [],
  };
}


export function validateEditor(editorForm, questionType) {
    const estimateError = validateEstimate(editorForm.estimate_minutes);
    if (estimateError) return estimateError;
    if (!editorForm.question_text.trim()) {
      return "Teks pertanyaan wajib diisi.";
    }

    if (questionType === "PG_TUNGGAL") {
      if (editorForm.options.length < 2) {
        return "Pilihan Ganda harus memiliki minimal dua opsi.";
      }

      const correct = editorForm.options.filter(
        (option) => option.is_correct
      ).length;

      if (correct !== 1) {
        return "Pilihan Ganda harus memiliki tepat satu kunci jawaban.";
      }
    }

    if (questionType === "PGK_MA") {
      if (editorForm.options.length < 2) {
        return "PG Kompleks harus memiliki minimal dua opsi.";
      }

      const correct = editorForm.options.filter(
        (option) => option.is_correct
      ).length;

      if (correct < 1) {
        return "PG Kompleks harus memiliki minimal satu kunci jawaban.";
      }
    }

    if (questionType === "PGK_KATEGORI") {
      if (editorForm.category_items.length < 2) {
        return "PG Kategori harus memiliki minimal dua pernyataan.";
      }

      if (
        editorForm.category_items.some(
          (item) => !item.item_text.trim()
        )
      ) {
        return "Semua pernyataan kategori wajib diisi.";
      }
    }

    if (
      questionType !== "PGK_KATEGORI" &&
      editorForm.options.some((option) => !option.option_text.trim())
    ) {
      return "Semua teks pilihan jawaban wajib diisi.";
    }

    return "";
  }

