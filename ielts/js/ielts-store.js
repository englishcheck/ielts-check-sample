/*
 * IELTS Mock Test shared module.
 * Uses the SAME Firebase project as TOEFL (quickcheck-25590) through the
 * shared firebase-config.js instance:
 *   ielts/question_bank        → question sets (developer write, signed-in read)
 *   ielts/results/{uid}/{id}   → a learner's own results (owner read/write)
 *   speakingUploads/{uid}/ielts/… → Speaking audio in Firebase Storage (owner write)
 * Pages must `await IELTS.ready()` before reading the cache.
 */
import { auth, db } from "../../toefl-sample/js/firebase-config.js";
import { FEBRUARY } from "./ielts-february.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { ref, get, set } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { getApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getStorage, ref as storageRef, uploadBytes } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

const BANK_PATH = "ielts/question_bank";
const RESULTS_PATH = (uid) => `ielts/results/${uid}`;

const SKILLS = ["listening", "reading", "writing", "speaking"];
const SKILL_LABEL = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking" };
const SKILL_MINUTES = { listening: 30, reading: 60, writing: 60, speaking: 15 };

// The developer account (also the only account allowed to write the question bank in database.rules.json).
const DEVELOPER_EMAIL = "quickcheck.edu@gmail.com";

// The February packages (Paket 1-6) are the seed until the developer saves a bank.
const SEED = FEBRUARY;

// Approximate IELTS Academic band conversion for a /40 raw score.
const BAND_TABLE = [
  [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6],
  [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [0, 1]
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function newId(prefix) {
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
}

function bandFromRaw(correct, total) {
  if (!total) return null;
  const scaled = Math.round((correct / total) * 40);
  for (const [min, band] of BAND_TABLE) {
    if (scaled >= min) return band;
  }
  return 1;
}

// ---------- cache state ----------
let currentUser = null;
let bankCache = clone(SEED);
let bankFromCloud = false;
let resultsCache = [];
let loadError = "";
let readyPromise = null;

// Never let a stalled network leave the page blank: fall back after a few seconds.
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(label + " timed out")), ms))
  ]);
}

async function loadBank() {
  try {
    const snap = await withTimeout(get(ref(db, BANK_PATH)), 5000, "Question set load");
    if (snap.exists()) {
      bankCache = snap.val();
      bankFromCloud = true;
    } else {
      bankCache = clone(SEED); // no cloud copy yet; developer save creates it
    }
  } catch (err) {
    loadError = "Could not load question sets: " + err.message;
  }
}

async function loadResults() {
  resultsCache = [];
  if (!currentUser) return;
  try {
    const snap = await withTimeout(get(ref(db, RESULTS_PATH(currentUser.uid))), 5000, "Results load");
    const val = snap.exists() ? snap.val() : {};
    resultsCache = Object.values(val).sort((a, b) => (a.date < b.date ? 1 : -1));
  } catch (err) {
    loadError = "Could not load results: " + err.message;
  }
}

function ready() {
  if (!readyPromise) {
    const loaded = new Promise((resolve) => {
      let first = true;
      onAuthStateChanged(auth, async (user) => {
        currentUser = user || null;
        await Promise.all([loadBank(), loadResults()]);
        if (first) {
          first = false;
          resolve();
        }
      });
    });
    // Pages still render (with sample content) if Firebase never answers.
    readyPromise = Promise.race([
      loaded,
      new Promise((resolve) => setTimeout(() => {
        loadError = loadError || "Firebase did not respond; showing sample content.";
        resolve();
      }, 8000))
    ]);
  }
  return readyPromise;
}

function bank() {
  return bankCache;
}

function setsFor(skill) {
  return bankCache[skill] || [];
}

function findSet(setId) {
  for (const skill of SKILLS) {
    const hit = (bankCache[skill] || []).find((s) => s.id === setId);
    if (hit) return hit;
  }
  return null;
}

// Practice packages are sets tagged with practice: n inside a module.
function findPractice(skill, n) {
  return setsFor(skill).find((s) => Number(s.practice) === Number(n)) || null;
}

async function saveBank(value) {
  if (!currentUser) throw new Error("Sign in with the developer account to save question sets.");
  const payload = clone(value);
  // Firebase drops empty lists, so a bank with every set deleted would be missing from the database
  // and the seed would load again. This marker keeps the node, so an empty bank stays empty.
  payload.saved = true;
  await set(ref(db, BANK_PATH), payload);
  bankCache = payload;
  bankFromCloud = true;
}

async function resetBankToSample() {
  await saveBank(clone(SEED));
  return bankCache;
}

function results() {
  return resultsCache;
}

async function addResult(result) {
  if (!currentUser) throw new Error("Sign in to save your result.");
  const record = clone(result);
  record.id = record.id || newId("res");
  record.date = record.date || new Date().toISOString();
  await set(ref(db, `${RESULTS_PATH(currentUser.uid)}/${record.id}`), record);
  resultsCache = [record, ...resultsCache];
  return record;
}

// Upload a recorded answer to Storage. Returns the storage path to keep in the result.
async function uploadRecording(blob, path) {
  if (!currentUser) throw new Error("Sign in to upload your recording.");
  const storage = getStorage(getApp());
  await uploadBytes(storageRef(storage, path), blob, { contentType: blob.type || "audio/webm" });
  return path;
}

function latestResultBySkill() {
  const out = {};
  resultsCache.forEach((r) => {
    if (!out[r.skill]) out[r.skill] = r;
  });
  return out;
}

function dayKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// Two-way mode switch. The TOEFL navbar also links to the IELTS calendar.
function modeSwitchHTML(active) {
  const ielts = active === "ielts";
  return (
    '<nav class="mode-switch" aria-label="Test mode">' +
    '<a class="mode-option' + (ielts ? "" : " is-active") + '" href="../toefl-sample/study-plan.html">TOEFL ITP</a>' +
    '<a class="mode-option' + (ielts ? " is-active" : "") + '" href="calendar.html">IELTS</a>' +
    "</nav>"
  );
}

export const IELTS = {
  SKILLS,
  SKILL_LABEL,
  SKILL_MINUTES,
  ready,
  user: () => currentUser,
  // Only the verified developer account may manage question sets.
  isDeveloper: () => !!currentUser && String(currentUser.email || "").toLowerCase() === DEVELOPER_EMAIL && currentUser.emailVerified === true,
  loadError: () => loadError,
  bankFromCloud: () => bankFromCloud,
  bank,
  setsFor,
  findSet,
  findPractice,
  saveBank,
  resetBankToSample,
  results,
  addResult,
  uploadRecording,
  latestResultBySkill,
  bandFromRaw,
  dayKey,
  newId,
  modeSwitchHTML
};
window.IELTS = IELTS;
