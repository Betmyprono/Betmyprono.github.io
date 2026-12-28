// Validates the Portuguese question banks and Portuguese quiz metadata against
// the English sources. Usage: node scripts/validate-pt.mjs [slug ...]
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { quizzes } from "./site-data.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const only = new Set(args.map((s) => s.replace(/^.*\//, "").replace(/\.json$/, "")));
const selected = only.size ? quizzes.filter((q) => only.has(q.slug)) : quizzes;
const metaKeys = [
  "badge",
  "navLabel",
  "cardTitle",
  "heroAccent",
  "shortLead",
  "scribble",
  "posterTag",
  "posterStamp",
  "heroStats",
  "imageAlt",
];

const errors = [];
const warnings = [];
let banksOk = 0;
let metaOk = 0;
let questions = 0;

for (const meta of selected) {
  const slug = meta.slug;
  const enPath = join(root, "public", "assets", "data", `${slug}.json`);
  const ptPath = join(root, "public", "assets", "data", "pt", `${slug}.json`);
  const metaPath = join(root, "scripts", "pt-meta", `${slug}.json`);
  const en = JSON.parse(readFileSync(enPath, "utf8"));

  if (!existsSync(ptPath)) {
    errors.push(`${slug}: missing Portuguese bank public/assets/data/pt/${slug}.json`);
  } else {
    let pt;
    try {
      pt = JSON.parse(readFileSync(ptPath, "utf8"));
    } catch (error) {
      errors.push(`${slug}: invalid JSON in Portuguese bank (${error.message})`);
      pt = null;
    }
    if (pt) {
      const before = errors.length;
      if (pt.id !== slug) errors.push(`${slug}: id mismatch (${pt.id})`);
      if (!Array.isArray(pt.questions)) {
        errors.push(`${slug}: questions is not an array`);
      } else {
        if (pt.questions.length !== en.questions.length) {
          errors.push(`${slug}: ${pt.questions.length} questions, expected ${en.questions.length}`);
        }
        const n = Math.min(pt.questions.length, en.questions.length);
        for (let i = 0; i < n; i += 1) {
          const src = en.questions[i];
          const out = pt.questions[i];
          const where = `${slug} q${i + 1}`;
          if (!out || typeof out !== "object") {
            errors.push(`${where}: not an object`);
            continue;
          }
          for (const key of ["theme", "q", "fact"]) {
            if (typeof out[key] !== "string" || !out[key].trim()) errors.push(`${where}: empty ${key}`);
          }
          if (out.level !== src.level) errors.push(`${where}: level ${out.level} != ${src.level}`);
          if (out.answer !== src.answer) errors.push(`${where}: answer ${out.answer} != ${src.answer}`);
          if (!Array.isArray(out.options) || out.options.length !== 4) {
            errors.push(`${where}: needs 4 options`);
          } else {
            if (out.options.some((o) => typeof o !== "string" || !o.trim())) errors.push(`${where}: empty option`);
            const norm = out.options.map((o) => String(o).trim().toLowerCase());
            if (new Set(norm).size !== 4) errors.push(`${where}: duplicate options`);
          }
          if (typeof out.q === "string" && out.q.trim() === src.q.trim()) errors.push(`${where}: question not translated`);
          if (typeof out.fact === "string" && out.fact.trim() === src.fact.trim()) errors.push(`${where}: fact not translated`);
          if (typeof out.theme === "string" && out.theme.trim() === src.theme.trim()) {
            warnings.push(`${where}: theme identical to English (${src.theme})`);
          }
        }
      }
      if (errors.length === before) {
        banksOk += 1;
        questions += pt.questions.length;
      }
    }
  }

  if (!existsSync(metaPath)) {
    errors.push(`${slug}: missing metadata scripts/pt-meta/${slug}.json`);
  } else {
    let em;
    try {
      em = JSON.parse(readFileSync(metaPath, "utf8"));
    } catch (error) {
      errors.push(`${slug}: invalid JSON in metadata (${error.message})`);
      em = null;
    }
    if (em) {
      const before = errors.length;
      for (const key of metaKeys) {
        if (!(key in em)) errors.push(`${slug} meta: missing ${key}`);
      }
      for (const key of metaKeys) {
        if (key === "heroStats") {
          if (
            !Array.isArray(em.heroStats) ||
            em.heroStats.length !== 2 ||
            em.heroStats.some((label) => typeof label !== "string" || !label.trim())
          ) {
            errors.push(`${slug} meta: heroStats must be 2 non-empty labels`);
          }
        } else if (typeof em[key] !== "string" || !em[key].trim()) {
          errors.push(`${slug} meta: ${key} must be a non-empty string`);
        }
      }
      for (const key of ["cardTitle", "shortLead", "imageAlt"]) {
        if (typeof em[key] === "string" && em[key].trim() === meta[key].trim()) {
          errors.push(`${slug} meta: ${key} not translated`);
        }
      }
      if (errors.length === before) metaOk += 1;
    }
  }
}

for (const warning of warnings) console.log(`WARN  ${warning}`);
for (const error of errors) console.log(`ERROR ${error}`);
console.log(
  `Portuguese check: ${banksOk}/${selected.length} banks OK (${questions} questions), ${metaOk}/${selected.length} metadata OK, ${errors.length} error(s), ${warnings.length} warning(s).`,
);
process.exit(errors.length ? 1 : 0);
