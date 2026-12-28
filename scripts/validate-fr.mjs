// Valide les banques de questions françaises et les métadonnées des quizzes
// français par rapport aux sources anglaises. Usage : node scripts/validate-fr.mjs [slug ...]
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
  const ptPath = join(root, "public", "assets", "data", "fr", `${slug}.json`);
  const metaPath = join(root, "scripts", "fr-meta", `${slug}.json`);
  const en = JSON.parse(readFileSync(enPath, "utf8"));

  if (!existsSync(ptPath)) {
    errors.push(`${slug}: banque française manquante public/assets/data/fr/${slug}.json`);
  } else {
    let pt;
    try {
      pt = JSON.parse(readFileSync(ptPath, "utf8"));
    } catch (error) {
      errors.push(`${slug}: JSON invalide dans la banque française (${error.message})`);
      pt = null;
    }
    if (pt) {
      const before = errors.length;
      if (pt.id !== slug) errors.push(`${slug} : id différent (${pt.id})`);
      if (!Array.isArray(pt.questions)) {
        errors.push(`${slug} : questions n est pas un tableau`);
      } else {
        if (pt.questions.length !== en.questions.length) {
          errors.push(`${slug} : ${pt.questions.length} questions, attendu ${en.questions.length}`);
        }
        const n = Math.min(pt.questions.length, en.questions.length);
        for (let i = 0; i < n; i += 1) {
          const src = en.questions[i];
          const out = pt.questions[i];
          const where = `${slug} q${i + 1}`;
          if (!out || typeof out !== "object") {
            errors.push(`${where} : pas un objet`);
            continue;
          }
          for (const key of ["theme", "q", "fact"]) {
            if (typeof out[key] !== "string" || !out[key].trim()) errors.push(`${where} : ${key} vide`);
          }
          if (out.level !== src.level) errors.push(`${where} : niveau ${out.level} != ${src.level}`);
          if (out.answer !== src.answer) errors.push(`${where} : réponse ${out.answer} != ${src.answer}`);
          if (!Array.isArray(out.options) || out.options.length !== 4) {
            errors.push(`${where} : il faut 4 options`);
          } else {
            if (out.options.some((o) => typeof o !== "string" || !o.trim())) errors.push(`${where} : option vide`);
            const norm = out.options.map((o) => String(o).trim().toLowerCase());
            if (new Set(norm).size !== 4) errors.push(`${where} : options en double`);
          }
          if (typeof out.q === "string" && out.q.trim() === src.q.trim()) errors.push(`${where}: question non traduite`);
          if (typeof out.fact === "string" && out.fact.trim() === src.fact.trim()) errors.push(`${where}: fait non traduit`);
          if (typeof out.theme === "string" && out.theme.trim() === src.theme.trim()) {
            warnings.push(`${where}: thème identique à l anglais (${src.theme})`);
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
    errors.push(`${slug}: métadonnées manquantes scripts/fr-meta/${slug}.json`);
  } else {
    let em;
    try {
      em = JSON.parse(readFileSync(metaPath, "utf8"));
    } catch (error) {
      errors.push(`${slug}: JSON invalide dans les métadonnées (${error.message})`);
      em = null;
    }
    if (em) {
      const before = errors.length;
      for (const key of metaKeys) {
        if (!(key in em)) errors.push(`${slug} meta : clé manquante ${key}`);
      }
      for (const key of metaKeys) {
        if (key === "heroStats") {
          if (
            !Array.isArray(em.heroStats) ||
            em.heroStats.length !== 2 ||
            em.heroStats.some((label) => typeof label !== "string" || !label.trim())
          ) {
            errors.push(`${slug} meta : heroStats doit contenir 2 libellés non vides`);
          }
        } else if (typeof em[key] !== "string" || !em[key].trim()) {
          errors.push(`${slug} meta : ${key} doit être une chaîne non vide`);
        }
      }
      for (const key of ["cardTitle", "shortLead", "imageAlt"]) {
        if (typeof em[key] === "string" && em[key].trim() === meta[key].trim()) {
          errors.push(`${slug} meta : ${key} non traduit`);
        }
      }
      if (errors.length === before) metaOk += 1;
    }
  }
}

for (const warning of warnings) console.log(`WARN  ${warning}`);
for (const error of errors) console.log(`ERROR ${error}`);
console.log(
  `Contrôle français : ${banksOk}/${selected.length} banques OK (${questions} questions), ${metaOk}/${selected.length} métadonnées OK, ${errors.length} erreur(s), ${warnings.length} avertissement(s).`,
);
process.exit(errors.length ? 1 : 0);
