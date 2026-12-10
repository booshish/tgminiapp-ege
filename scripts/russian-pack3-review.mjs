import assert from "node:assert/strict";
import test from "node:test";
import { createContentLoader } from "./content-source-loader.mjs";
import { assertRetiredRussian, assertRetiredRussianStorage, assertLetterSample, assertAccentSample,
  assertSpellingSample, assertPassageSample } from "./fixtures/russian-review.mjs";

const load=createContentLoader();
const {checkTaskAnswer}=load("src/lib/tasks.ts");

// The release is retired. Keep its precise absence contract, then exercise the
// language/answer mechanics on small explicit samples, never on a restored bank.
test("pack 3: retired entries and spelling sources cannot re-enter the catalog",()=>{
  assertRetiredRussian(load,3);
  assert.deepEqual(load("src/lib/content/russian-pack3.ts").russianPack3,[]);
  assert.deepEqual(load("src/lib/content/russian-pack3-ege-spelling.ts").pack3SpellingExercises,[]);
});

test("pack 3: missing-letter keys are reconstructed from a separately filled sentence",()=>{
  assertLetterSample(checkTaskAnswer,'');
});

test("pack 3: accent choices agree with an explicit normative word list",()=>{
  assertAccentSample(checkTaskAnswer);
});

test("pack 3: spelling rows have one-character holes and independently recomputed keys",()=>{
  assertSpellingSample(checkTaskAnswer);
});

test("pack 3: source references, lexical extraction and punctuation markers remain valid",()=>{
  assertPassageSample(checkTaskAnswer);
});

test("pack 3: retired session IDs stay unavailable while saved answers survive reload",()=>{
  assertRetiredRussianStorage(load,1,3);
});
