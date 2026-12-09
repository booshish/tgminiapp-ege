import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createContentLoader } from "./content-source-loader.mjs";
import { generateBatch, verifyBatch } from "./oge6-8-author-batch.mjs";
import { publishedCorpus } from "./import-tasks.mjs";

const catalogue = JSON.parse(readFileSync(new URL("../docs/oge36-prototypes.json", import.meta.url), "utf8"));
const targets = new Map([[6,13],[7,8],[8,7]]);

test("OGE 6–8 author batch contains exactly ten verified tasks for each registered prototype", () => {
  const { tasks, checks } = generateBatch();
  const verification = verifyBatch({ tasks, checks });
  assert.equal(verification.length, 280);
  assert.equal(tasks.length, 280);
  assert.equal(new Set(tasks.map((task) => task.id)).size, 280);
  for (const [number, count] of targets) {
    const listed = catalogue.numbers.find((item) => item.number === number);
    const entries = catalogue.prototypes.filter((item) => item.number === number);
    assert.equal(listed.prototypeCount, count);
    assert.equal(entries.length, count);
    for (const prototype of entries) {
      assert.equal(tasks.filter((task) => task.editorialPrototypeId === prototype.id).length, 10);
    }
  }
  assert.equal(tasks.filter((task) => task.examNumber === 6).length, 130);
  assert.equal(tasks.filter((task) => task.examNumber === 7).length, 80);
  assert.equal(tasks.filter((task) => task.examNumber === 8).length, 70);
  for (const task of tasks) {
    assert.deepEqual(task.examType, ["ОГЭ"]);
    assert.equal(task.subjectId, "math");
    assert.equal(task.answerRule.type, "number");
    assert.ok(task.solution.length > 1);
    assert.ok(!task.answerDisplay.includes("/"), `${task.id}: answer must use the supported finite decimal/integer form`);
    assert.doesNotMatch(task.conditionLatex ?? "", /[А-Яа-яЁё]/);
  }
});

test("released OGE 6–8 batch is precisely enabled, indexed, lazy-loaded and classified by prototype", async () => {
  const corpus = publishedCorpus();
  const batch = corpus.filter((task) => /^oge-math-oge36-n[678]-/.test(task.id));
  assert.equal(batch.length, 280);
  assert.equal(new Set(batch.map((task) => task.id)).size, 280);
  for (const [number, count] of targets) assert.equal(batch.filter((task) => task.examNumber === number).length, 10 * count);
  for (const prototype of catalogue.prototypes.filter((item) => targets.has(item.number))) {
    assert.equal(batch.filter((task) => task.editorialPrototypeId === prototype.id).length, 10, prototype.id);
  }
  const load = createContentLoader();
  const { availableTaskIds, taskBankAvailable, isTaskAvailableToUser } = load("src/lib/task-bank-availability.ts");
  assert.equal(taskBankAvailable, false);
  const enabled = batch.filter((task) => availableTaskIds.includes(task.id));
  assert.equal(enabled.length, 280);
  assert.ok(batch.every(isTaskAvailableToUser));
  const bank = load("src/lib/tasks.ts");
  const { ensureTaskPackages } = load("src/lib/task-packages.ts");
  const oldFetch = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(readFileSync(new URL(`../public${url}`, import.meta.url), "utf8"));
  try {
    for (const [number, count] of targets) {
      const filter = { examType: "ОГЭ", subjectId: "math", examNumber: number, publicOnly: true };
      assert.equal(bank.getPracticeTaskCount(filter), count * 10);
      await ensureTaskPackages(filter);
      const visible = bank.getPracticeTasks(filter);
      assert.equal(visible.length, count * 10);
      assert.ok(visible.every((task) => availableTaskIds.includes(task.id)));
    }
  } finally { globalThis.fetch = oldFetch; }
  const classification = JSON.parse(readFileSync(new URL("../docs/task-classification-map.json", import.meta.url), "utf8"));
  const classified = new Map(classification.records.map((record) => [record.taskId, record]));
  const { getTaskClassification } = load("src/lib/task-taxonomy.ts");
  for (const task of batch) {
    assert.equal(classified.get(task.id)?.subtypeId, `math-subtype-${task.editorialPrototypeId}`);
    assert.equal(getTaskClassification(task.id)?.subtypeId, `math-subtype-${task.editorialPrototypeId}`);
  }
});
