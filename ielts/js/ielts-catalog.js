/*
 * IELTS question catalogue and analysis rules, from the Quick Check guides:
 * - Listening: 13 question types, 6 Listening Skills, 6 practice packages.
 * - Reading: 16 question types, 6 Reading Skills, 6 practice packages.
 * Pure functions only (no Firebase, no DOM) so they can be tested in Node.
 */

export const SKILLS = {
  listening: {
    main: "Main Ideas & Overall Understanding",
    specific: "Specific Information & Details",
    views: "Speakers’ Views, Opinions & Classification",
    synth: "Synthesising & Organising Information",
    sequence: "Following Sequences & Processes",
    spatial: "Spatial & Visual Interpretation"
  },
  reading: {
    main: "Main Ideas & Gist",
    specific: "Specific Information & Details",
    views: "Writer’s Views & Opinions",
    relationships: "Relationships & Connections",
    synth: "Synthesising & Organising Information",
    visual: "Interpreting Descriptions & Visual Information"
  }
};

// family: how the question is answered in the interface
//   choice = pick one option (letter), tfng/ynng = fixed words, multi = pick several,
//   text = type a word or phrase
export const TYPES = {
  listening: {
    mcq: { label: "Multiple Choice", skill: "main", family: "choice" },
    mcma: { label: "Multiple Choice with Multiple Answers", skill: "main", family: "multi" },
    form: { label: "Form Completion", skill: "specific", family: "text" },
    short: { label: "Short-answer Questions", skill: "specific", family: "text" },
    matchfeat: { label: "Matching", skill: "views", family: "choice" },
    classify: { label: "Classification", skill: "views", family: "choice" },
    note: { label: "Note Completion", skill: "synth", family: "text" },
    table: { label: "Table Completion", skill: "synth", family: "text" },
    summary: { label: "Summary Completion", skill: "synth", family: "text" },
    flow: { label: "Flow-chart Completion", skill: "sequence", family: "text" },
    sentence: { label: "Sentence Completion", skill: "sequence", family: "text" },
    mapplan: { label: "Map or Plan Labelling", skill: "spatial", family: "choice" },
    diagram: { label: "Diagram Labelling", skill: "spatial", family: "text" }
  },
  reading: {
    mcq: { label: "Multiple Choice", skill: "main", family: "choice" },
    mcma: { label: "Multiple Choice with Multiple Answers", skill: "relationships", family: "multi" },
    tfng: { label: "True / False / Not Given", skill: "specific", family: "tfng" },
    ynng: { label: "Yes / No / Not Given", skill: "views", family: "ynng" },
    headings: { label: "Matching Headings", skill: "main", family: "choice" },
    matchinfo: { label: "Matching Information", skill: "specific", family: "choice" },
    matchfeat: { label: "Matching Features", skill: "relationships", family: "choice" },
    matchend: { label: "Matching Sentence Endings", skill: "relationships", family: "choice" },
    sentence: { label: "Sentence Completion", skill: "specific", family: "text" },
    summary: { label: "Summary Completion", skill: "synth", family: "text" },
    summarybox: { label: "Summary Completion with Box", skill: "synth", family: "choice" },
    note: { label: "Note Completion", skill: "synth", family: "text" },
    table: { label: "Table Completion", skill: "synth", family: "text" },
    flow: { label: "Flow-chart Completion", skill: "synth", family: "text" },
    diagram: { label: "Diagram Label Completion", skill: "visual", family: "text" },
    short: { label: "Short-answer Questions", skill: "specific", family: "text" }
  }
};

// Six internal practice packages per module (Quick Check catalogue, not official IELTS parts).
export const PRACTICE = {
  listening: [
    { n: 1, skill: "main", types: ["mcq", "mcma"] },
    { n: 2, skill: "specific", types: ["form", "short"] },
    { n: 3, skill: "views", types: ["matchfeat", "classify"] },
    { n: 4, skill: "synth", types: ["note", "table", "summary"] },
    { n: 5, skill: "sequence", types: ["flow", "sentence"] },
    { n: 6, skill: "spatial", types: ["mapplan", "diagram"] }
  ],
  reading: [
    { n: 1, skill: "main", types: ["headings", "mcq", "matchend", "summarybox"] },
    { n: 2, skill: "specific", types: ["tfng", "matchinfo", "sentence", "short"] },
    { n: 3, skill: "views", types: ["ynng", "matchfeat", "mcma"] },
    { n: 4, skill: "relationships", types: ["matchfeat", "matchinfo", "matchend", "mcma"] },
    { n: 5, skill: "synth", types: ["summary", "note", "table"] },
    { n: 6, skill: "visual", types: ["diagram", "flow", "sentence", "mcq"] }
  ]
};

export function typeOf(module, code) {
  return (TYPES[module] || {})[code] || null;
}

export function skillOf(module, item) {
  if (item.skill) return item.skill;
  const t = typeOf(module, item.type);
  return t ? t.skill : null;
}

// ---------- Marking ----------
function norm(v) {
  return String(v == null ? "" : v).trim().replace(/\s+/g, " ").toLowerCase();
}

// Returns true/false. Empty answers are always incorrect (guide: blank = 0 points).
export function scoreItem(module, item, given) {
  const t = typeOf(module, item.type);
  const family = t ? t.family : null;
  if (family === "multi") {
    const g = Array.isArray(given) ? given.map(norm).filter(Boolean).sort() : [];
    if (!g.length) return false;
    const e = (item.answers || []).map(norm).sort();
    return g.length === e.length && g.every((v, i) => v === e[i]);
  }
  if (norm(given) === "") return false;
  if (family === "text") {
    // Developer may list alternative answers separated by "/".
    return String(item.answer || "").split("/").map(norm).includes(norm(given));
  }
  return norm(given) === norm(item.answer);
}

// ---------- Analysis (per guide sections 3–9) ----------
// itemResults: [{ id, setId, type, skill, correct }] for one module.

export function typeStats(rows) {
  const by = {};
  rows.forEach((r) => {
    const t = by[r.type] || (by[r.type] = { type: r.type, label: (typeOf("listening", r.type) || typeOf("reading", r.type) || { label: r.type }).label, correct: 0, total: 0 });
    t.total++;
    if (r.correct) t.correct++;
  });
  return Object.values(by).map((t) => ({ ...t, pct: t.total ? Math.round((t.correct / t.total) * 1000) / 10 : null }));
}

// Evidence level from the guides: HIGH / MEDIUM / LIMITED / NOT_TESTED.
export function evidence(total, types, passages) {
  if (!total) return "NOT_TESTED";
  if (total >= 8 && types >= 2 && passages >= 2) return "HIGH";
  if (total >= 5 && types >= 2) return "MEDIUM";
  return "LIMITED";
}

// Internal Quick Check performance category (guide 7.3).
export function category(pct) {
  if (pct == null) return "not_tested";
  if (pct < 50) return "high_priority";
  if (pct < 65) return "weakness";
  if (pct < 80) return "developing";
  return "strength";
}

// Listening: average of question-type percentages inside a skill.
// Reading: pooled correct / total inside a skill (as written in the Reading guide).
export function skillStats(module, rows) {
  const out = {};
  Object.keys(SKILLS[module]).forEach((key) => {
    const mine = rows.filter((r) => r.skill === key);
    const total = mine.length;
    const correct = mine.filter((r) => r.correct).length;
    const types = typeStats(mine);
    const passages = new Set(mine.map((r) => r.setId)).size;
    let pct = null;
    if (total) {
      pct = module === "listening"
        ? types.reduce((a, t) => a + t.pct, 0) / types.length
        : (correct / total) * 100;
      pct = Math.round(pct * 10) / 10;
    }
    out[key] = {
      key,
      label: SKILLS[module][key],
      total,
      correct,
      passages,
      types,
      pct,
      evidence: evidence(total, types.length, passages),
      category: category(pct)
    };
  });
  return out;
}

const EVIDENCE_RANK = { HIGH: 0, MEDIUM: 1, LIMITED: 2, NOT_TESTED: 3 };

// Picks the main recommendation (lowest skill with enough evidence, weakest question type inside it)
// and up to two alternatives. Never recommends a skill with no data.
export function recommend(module, skills) {
  const tested = Object.values(skills).filter((s) => s.pct != null);
  if (!tested.length) {
    return { status: "none", message: "Belum ada soal yang bisa dianalisis. Kerjakan mock test terlebih dahulu." };
  }
  const ordered = tested.slice().sort((a, b) => {
    const strongA = EVIDENCE_RANK[a.evidence] <= 1 ? 0 : 1;
    const strongB = EVIDENCE_RANK[b.evidence] <= 1 ? 0 : 1;
    return strongA - strongB || a.pct - b.pct;
  });
  const lowest = ordered[0];
  if (lowest.category === "strength") {
    return { status: "maintain", message: "Semua skill yang diuji sudah relatif kuat. Pertahankan dengan practice pengayaan." };
  }
  const practiceFor = (key) => {
    const p = PRACTICE[module].find((x) => x.skill === key);
    return p ? { n: p.n, skill: key, title: SKILLS[module][key], module } : null;
  };
  const weakest = lowest.types.slice().sort((a, b) => a.pct - b.pct)[0] || null;
  const alternatives = ordered.slice(1).filter((s) => s.pct != null && s.category !== "strength").slice(0, 2)
    .map((s) => practiceFor(s.key)).filter(Boolean);
  return {
    status: lowest.evidence === "LIMITED" ? "preliminary" : "recommend",
    primary: practiceFor(lowest.key),
    skill: lowest,
    weakestType: weakest,
    alternatives,
    level: practiceLevel(lowest.pct),
    caution: lowest.evidence === "LIMITED"
  };
}

// Practice level by skill percentage (guide 8.3, simplified to three bands).
export function practiceLevel(pct) {
  if (pct == null) return "";
  if (pct < 50) return "Dasar: perkuat pemahaman dan strategi dasar";
  if (pct < 65) return "Sesuai level dasar: latihan terarah pada kelemahan";
  if (pct < 80) return "Sesuai level dasar: variasi topik dan tipe soal";
  return "Pengayaan: tantangan satu tingkat di atas";
}

// Plain-language explanation. AI-style wording is produced from the rules above,
// never by changing the numbers.
export function explain(module, rec) {
  if (rec.status === "none" || rec.status === "maintain") return rec.message;
  const s = rec.skill;
  const why = s.correct + " dari " + s.total + " jawaban benar pada skill ini (" + s.pct + "%).";
  const type = rec.weakestType
    ? " Tipe soal paling lemah: " + rec.weakestType.label + " (" + rec.weakestType.correct + "/" + rec.weakestType.total + ")."
    : "";
  const caution = rec.caution ? " Hasil ini masih indikasi awal karena jumlah soalnya terbatas." : "";
  return "Latihan yang disarankan: " + rec.primary.title + ". " + why + type + caution;
}

// ---------- Developer input format ----------
// One item per line. Fields are separated by " | ".
//   listening/reading:
//     tfng | statement | TRUE                        (also ynng: YES / NO / NOT GIVEN)
//     text-type | prompt with ___ | answer           (alternatives: answer1/answer2)
//     mcq, matchfeat, classify, mapplan, headings, matchinfo, matchend, summarybox
//         | prompt | Option A; Option B; Option C | B    (answer = option letter)
//     mcma | prompt | Option A; Option B; Option C; Option D | A,C
//   writing:   essay | task prompt | minimum words | minutes
//   speaking:  speak | examiner question | seconds to answer | part (1–3)
//              cue | topic | bullet one; bullet two | seconds to answer | part (2)
export function parseItemLine(skill, line, idPrefix, num) {
  const parts = line.split("|").map((p) => p.trim());
  const code = (parts[0] || "").toLowerCase();
  const base = { id: idPrefix + "-" + num, num, type: code };
  const int = (v, d) => (parseInt(v, 10) > 0 ? parseInt(v, 10) : d);

  if (skill === "writing") {
    if (code !== "essay") throw new Error('Writing items must start with "essay".');
    if (!parts[1]) throw new Error("Writing task needs a prompt.");
    return { ...base, prompt: parts[1], words: int(parts[2], 150), minutes: int(parts[3], 20) };
  }
  if (skill === "speaking") {
    if (code === "speak") {
      if (!parts[1]) throw new Error("Speaking question needs text.");
      return { ...base, prompt: parts[1], seconds: int(parts[2], 60), part: int(parts[3], 1) };
    }
    if (code === "cue") {
      const bullets = (parts[2] || "").split(";").map((b) => b.trim()).filter(Boolean);
      if (!parts[1] || !bullets.length) throw new Error("Cue card needs a topic and bullet points.");
      return { ...base, prompt: parts[1], bullets, seconds: int(parts[3], 120), part: int(parts[4], 2) };
    }
    throw new Error('Speaking items must start with "speak" or "cue".');
  }

  const t = typeOf(skill, code);
  if (!t) throw new Error('"' + code + '" is not a ' + skill + " question type.");
  if (!parts[1]) throw new Error("Question needs a prompt.");

  if (t.family === "tfng" || t.family === "ynng") {
    const allowed = t.family === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : ["YES", "NO", "NOT GIVEN"];
    const ans = (parts[2] || "").toUpperCase();
    if (!allowed.includes(ans)) throw new Error("Answer must be one of: " + allowed.join(", ") + ".");
    return { ...base, prompt: parts[1], answer: ans };
  }
  if (t.family === "text") {
    if (!parts[2]) throw new Error("Text question needs an answer.");
    return { ...base, prompt: parts[1], answer: parts[2] };
  }
  const options = (parts[2] || "").split(";").map((o) => o.trim()).filter(Boolean);
  if (options.length < 2) throw new Error("Choice questions need at least two options separated by ;");
  const letters = options.map((_, i) => String.fromCharCode(65 + i));
  if (t.family === "multi") {
    const answers = (parts[3] || "").split(",").map((a) => a.trim().toUpperCase()).filter(Boolean);
    if (!answers.length || answers.some((a) => !letters.includes(a))) throw new Error("Answers must be option letters, e.g. A,C.");
    return { ...base, prompt: parts[1], options, answers };
  }
  const answer = (parts[3] || "").trim().toUpperCase();
  if (!letters.includes(answer)) throw new Error("Answer must be one option letter (A–" + letters[letters.length - 1] + ").");
  return { ...base, prompt: parts[1], options, answer };
}

export function serializeItem(item) {
  const t = item.type;
  if (item.words) return ["essay", item.prompt, item.words, item.minutes].join(" | ");
  if (t === "speak") return ["speak", item.prompt, item.seconds, item.part].join(" | ");
  if (t === "cue") return ["cue", item.prompt, item.bullets.join("; "), item.seconds, item.part].join(" | ");
  if (item.answers) return [t, item.prompt, item.options.join("; "), item.answers.join(",")].join(" | ");
  if (item.options) return [t, item.prompt, item.options.join("; "), item.answer].join(" | ");
  return [t, item.prompt, item.answer].join(" | ");
}
