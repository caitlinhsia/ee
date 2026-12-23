// Reading level: Flesch-Kincaid grade blended with how rare the vocabulary is.
// Used by the site for pasted texts and by tools/build_readings.mjs, so both agree.
export const wordsIn = t => t.match(/[A-Za-z]+(?:[’'-][A-Za-z]+)*/g) ?? [];
const syllables = w => {
  w = w.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return 1;
  return Math.max(1, (w.replace(/(?:[^laeiouy]es|[^dt]ed|[^laeiouy]e)$/, m => m[0]).replace(/^y/, '').match(/[aeiouy]{1,2}/g) ?? []).length);
};
export async function measure(paras, zipf) {
  const text = paras.join('\n'), words = wordsIn(text);
  if (!words.length) return { words: 0, grade: 0, level: 'Easier', rare: 0 };
  const sentences = Math.max(1, paras.flatMap(p => p.split(/[.!?;]+["”’)]*\s+(?=["“‘(A-Z])|\n/)).filter(s => /[a-z]/i.test(s)).length);
  const fk = 0.39 * words.length / sentences + 11.8 * words.reduce((n, w) => n + syllables(w), 0) / words.length - 15.59;
  // Names are not hard vocabulary, so count only words that appear in lower case.
  const plain = [...new Set(words.filter(w => /^[a-z]/.test(w)))];
  let hard = 0;
  for (const w of plain) if (await zipf(w) < 3.6) hard++;
  const rare = hard / Math.max(1, plain.length);
  const grade = Math.round(Math.min(13, Math.max(2, 0.5 * fk + 1 + rare * 40)));
  return { words: words.length, grade, rare: Math.round(rare * 100), level: grade <= 5 ? 'Easier' : grade <= 8 ? 'Middle' : 'Stretch' };
}
