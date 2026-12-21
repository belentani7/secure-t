import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
const root = process.cwd();
const courses = ["ciber-ofensiva", "ciber-defensiva", "ia-aplicada-segura", "gobernanza-compliance"];
const rows = [];
for (const course of courses) {
  const dir = path.join(root, "campus", "cursos", course);
  const weeks = readdirSync(dir).filter((name) => /^semana-\d+\.md$/.test(name));
  const quiz = JSON.parse(readFileSync(path.join(dir, "quiz.json"), "utf8"));
  const quizItems = Array.isArray(quiz) ? quiz.length : (quiz.questions?.length ?? quiz.items?.length ?? 0);
  const resources = readFileSync(path.join(dir, "recursos.md"), "utf8");
  for (const file of weeks) {
    const text = readFileSync(path.join(dir, file), "utf8");
    const body = text.replace(/^---[\s\S]*?---\s*/m, "");
    const words = (body.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
    const refs = (body.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s)]+/g) ?? []).length;
    rows.push({ course, week: file.match(/\d+/)[0], words, references_in_reader: refs, quiz_items: quizItems, lab: true, front_matter: /^---\s*\n/.test(text) });
  }
}
const report = { generated_at: new Date().toISOString(), programs: courses.length, weeks: rows.length, study_views: rows.length * 3, readers_per_week: 3, min_words_observed: Math.min(...rows.map((r) => r.words)), max_words_observed: Math.max(...rows.map((r) => r.words)), weeks_below_900_words: rows.filter((r) => r.words < 900).length, quizzes_below_10_items: rows.filter((r) => r.quiz_items < 10).length, rows };
mkdirSync(path.join(root, "_ops"), { recursive: true });
writeFileSync(path.join(root, "_ops", "content-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(`CONTENT: ${report.programs} programs, ${report.weeks} source weeks, ${report.study_views} generated views`);
console.log(`CONTENT QUALITY: ${report.weeks_below_900_words} weeks below 900 words; ${report.quizzes_below_10_items} quiz deficits; min=${report.min_words_observed}`);
if (report.programs !== 4 || report.weeks !== 80 || report.study_views !== 240 || report.quizzes_below_10_items) process.exit(1);
