import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createContentLoader } from "./content-source-loader.mjs";
import {contentFingerprint} from './content-review-evidence.mjs';
import {structuralIssues} from './import-tasks.mjs';
test("retained package bytes, metadata, reviews and publication identities agree", () => {
 const load=createContentLoader(),index=load('src/lib/task-package-index.ts').taskPackageIndex;
 const ids=load('src/lib/task-bank-availability.ts').availableTaskIds;
 const seen=new Set();
 for(const shard of index){
  const body=readFileSync(new URL(`../public/task-packages/${shard.file}`,import.meta.url),'utf8');
  assert.equal(createHash('sha256').update(body).digest('hex'),shard.sha256);
  const tasks=JSON.parse(body);assert.deepEqual(tasks.map(t=>t.id),shard.tasks.map(t=>t.id));
  for(const t of tasks){assert.equal(seen.has(t.id),false);seen.add(t.id);assert.deepEqual(structuralIssues(t),[]);assert.equal(load('src/lib/content-publication.ts').getPublicationDecision(t.publication).allowed,true);assert.match(contentFingerprint(t),/^[a-f0-9]{64}$/);}
 }
 assert.deepEqual(seen,new Set(ids));
});

test("lazy loader fetches only requested number, deduplicates concurrent/repeated fetches and appends without reordering", async () => {
  const load = createContentLoader();
  const bank = load("src/lib/tasks.ts");
  const { ensureTaskPackages } = load("src/lib/task-packages.ts");
  const previous = bank.practiceBank.map((t) => t.id);
  const filter = { examType: "ОГЭ", subjectId: "math", examNumber: 10 };
  const count = bank.getPracticeTasks(filter).length;
  const { taskPackageIndex } = load("src/lib/task-package-index.ts");
  const relevant = taskPackageIndex.filter(p => p.tasks.some(t => t.subjectId === "math" && t.examType[0] === "ОГЭ" && t.examNumber === 10));
  const additional = relevant.reduce((n,p) => n+p.tasks.length,0);
  assert.equal(bank.getPracticeTaskCount(filter), count + additional);
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (url) => {
    requests.push(url);
    return new Response(readFileSync(new URL(`../public${url}`, import.meta.url), "utf8"));
  };
  try {
    await ensureTaskPackages();
    assert.equal(requests.length, 0);
    await Promise.all([ensureTaskPackages(filter), ensureTaskPackages(filter)]);
    await ensureTaskPackages(filter);
    assert.equal(requests.length, relevant.length);
    assert.equal(bank.getPracticeTasks(filter).length, count + additional);
    assert.equal(bank.getPracticeTaskCount(filter), count + additional);
    assert.deepEqual(bank.practiceBank.slice(0, previous.length).map((t) => t.id), previous);
    assert.equal(bank.getPracticeTasks({ ...filter, examNumber: 3 }).filter((t) => t.id.includes("pilot")).length, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("corrupt or unavailable shards never register; saved ID restores only its shard and failure is retryable", async () => {
  const load = createContentLoader();
  const bank = load("src/lib/tasks.ts");
  const { ensureTaskPackages } = load("src/lib/task-packages.ts");
  const initial = bank.practiceBank.length;
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("[]");
    await assert.rejects(ensureTaskPackages(undefined, "oge-math-count-ratio-20261205-light"), /повреждён/);
    assert.equal(bank.practiceBank.length, initial);
    globalThis.fetch = async (url) => new Response(readFileSync(new URL(`../public${url}`, import.meta.url), "utf8"));
    await ensureTaskPackages(undefined, "oge-math-count-ratio-20261205-light");
    assert.equal(bank.practiceBank.length, initial + 3);
    const task=bank.practiceBank.at(-1);
    assert.equal(bank.checkTaskAnswer(task.answerDisplay, task.answerRule).correct, true);
    assert.equal(bank.checkTaskAnswer("999999", bank.practiceBank.at(-1).answerRule).correct, false);
    const { parseLearningState, emptyLearningState } = load("src/lib/learning-events.ts");
    const { appendCheckedAnswer } = load("src/lib/learning-mutations.ts");
    const result = appendCheckedAnswer(emptyLearningState, bank.practiceBank.at(-1), bank.practiceBank.at(-1).answerDisplay, true, "pilot-history-check");
    const once = parseLearningState(JSON.stringify(result.state));
    assert.equal(once.events.length, 1);
    assert.equal(once.events[0].subjectId, "math");
    assert.deepEqual(parseLearningState(JSON.stringify(once)).events, once.events);
  } finally { globalThis.fetch = originalFetch; }
});
