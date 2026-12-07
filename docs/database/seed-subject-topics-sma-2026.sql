-- Import tema dan topik dari docs/materi-topik-sma.csv ke public.subject_themes dan public.subject_topics.
-- Jalankan melalui Supabase SQL Editor.
-- Catatan: subject_code di-resolve otomatis dari public.subjects (education_level_id = 'sma') berdasarkan nama mapel.

BEGIN;

WITH raw_rows(subject_name, theme, topic, syllabus) AS (
  VALUES
    ('Matematika', 'Bilangan', 'Eksponen dan logaritma', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Bilangan', 'Barisan dan deret aritmetika serta geometri', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Bilangan', 'Bunga majemuk dan anuitas', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Aljabar dan Fungsi', 'Sistem persamaan dan pertidaksamaan linear', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Aljabar dan Fungsi', 'Fungsi kuadrat dan grafiknya', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Aljabar dan Fungsi', 'Fungsi komposisi dan fungsi invers', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Aljabar dan Fungsi', 'Polinomial dan teorema sisa', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Aljabar dan Fungsi', 'Matriks dan determinan', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Geometri dan Trigonometri', 'Perbandingan dan identitas trigonometri', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Geometri dan Trigonometri', 'Aturan sinus dan kosinus', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Geometri dan Trigonometri', 'Lingkaran dan garis singgung', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Geometri dan Trigonometri', 'Dimensi tiga: jarak dan sudut', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Kalkulus', 'Limit fungsi aljabar', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Kalkulus', 'Turunan fungsi dan nilai stasioner', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Kalkulus', 'Integral tak tentu dan integral tentu', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Data dan Peluang', 'Statistika: ukuran pemusatan dan penyebaran', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Data dan Peluang', 'Kaidah pencacahan, permutasi, dan kombinasi', 'Kurikulum Merdeka 2026'),
    ('Matematika', 'Data dan Peluang', 'Peluang kejadian majemuk dan bersyarat', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menemukan informasi', 'Informasi tersurat dan rincian teks kompleks', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menemukan informasi', 'Makna kata teknis dan istilah ilmiah', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menemukan informasi', 'Interpretasi tabel, grafik, dan infografis', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menemukan informasi', 'Prosedur dan alur argumen kompleks', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menyimpulkan isi bacaan', 'Ide pokok, tesis, dan simpulan paragraf', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menyimpulkan isi bacaan', 'Hubungan antargagasan dan sebab-akibat', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menyimpulkan isi bacaan', 'Karakter, sudut pandang, dan konflik sastra', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menyimpulkan isi bacaan', 'Nilai budaya, moral, dan amanat teks', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menyimpulkan isi bacaan', 'Majas, citraan, dan makna puisi', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menilai dan menanggapi', 'Fakta, opini, dan validitas argumen', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menilai dan menanggapi', 'Kesesuaian judul, tesis, dan isi teks', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menilai dan menanggapi', 'Membandingkan dua teks atau lebih', 'Kurikulum Merdeka 2026'),
    ('Bahasa Indonesia', 'Menilai dan menanggapi', 'Menilai efektivitas bahasa dan koherensi', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Finding explicit information', 'Explicit details and specific facts', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Finding explicit information', 'Vocabulary in context and idioms', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Finding explicit information', 'Reading charts, tables, and infographics', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Finding explicit information', 'Sequence of events and procedures', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Inferring and interpreting', 'Main idea, topic, and summary', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Inferring and interpreting', 'Author''s purpose, tone, and attitude', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Inferring and interpreting', 'Cause-effect and logical inference', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Inferring and interpreting', 'Character traits, plot, and moral value', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Evaluating and responding', 'Fact versus opinion in arguments', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Evaluating and responding', 'Supporting evidence and counterarguments', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Evaluating and responding', 'Comparing two texts or viewpoints', 'Kurikulum Merdeka 2026'),
    ('Bahasa Inggris', 'Evaluating and responding', 'Text structure and coherence', 'Kurikulum Merdeka 2026')
),
resolved AS (
  SELECT
    COALESCE(
      s.subject_code,
      CASE r.subject_name
        WHEN 'Matematika' THEN 'MAT-SMA'
        WHEN 'Bahasa Indonesia' THEN 'BI-SMA'
        WHEN 'Bahasa Inggris' THEN 'BING-SMA'
      END
    ) AS subject_code,
    r.theme,
    r.topic,
    r.syllabus
  FROM raw_rows r
  LEFT JOIN public.subjects s
    ON lower(btrim(s.education_level_id)) = 'sma'
   AND lower(btrim(s.name)) = lower(btrim(r.subject_name))
),
inserted_themes AS (
  INSERT INTO public.subject_themes (subject, theme)
  SELECT DISTINCT res.subject_code, res.theme
  FROM resolved res
  WHERE NOT EXISTS (
    SELECT 1
    FROM public.subject_themes th
    WHERE th.subject = res.subject_code
      AND th.theme = res.theme
  )
  RETURNING subject, theme
)
INSERT INTO public.subject_topics (
  subject_code, theme, topic, syllabus, learning_material, learning_material_url
)
SELECT
  res.subject_code,
  res.theme,
  res.topic,
  res.syllabus,
  '',
  ''
FROM resolved res
WHERE NOT EXISTS (
  SELECT 1
  FROM public.subject_topics t
  WHERE t.subject_code = res.subject_code
    AND t.theme = res.theme
    AND t.topic = res.topic
    AND t.syllabus IS NOT DISTINCT FROM res.syllabus
);

COMMIT;
