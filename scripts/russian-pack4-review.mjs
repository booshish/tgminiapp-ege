import assert from "node:assert/strict";
import test from "node:test";
import { createContentLoader } from "./content-source-loader.mjs";
import { assertRetiredRussian, assertRetiredRussianStorage, assertLetterSample, assertAccentSample,
  assertSpellingSample, assertPassageSample } from "./fixtures/russian-review.mjs";

const load=createContentLoader();
const {checkTaskAnswer}=load("src/lib/tasks.ts");

// The release is retired. Keep its precise absence contract, then exercise the
// language/answer mechanics on small explicit samples, never on a restored bank.
test("pack 4: retired entries and spelling sources cannot re-enter the catalog",()=>{
  assertRetiredRussian(load,4);
  assert.deepEqual(load("src/lib/content/russian-pack4.ts").russianPack4,[]);
  assert.deepEqual(load("src/lib/content/russian-pack4-ege-spelling.ts").pack4SpellingExercises,[]);
});

test("pack 4: missing-letter keys are reconstructed from a separately filled sentence",()=>{
  assertLetterSample(checkTaskAnswer,'..');
});

test("pack 4: accent choices agree with an explicit normative word list",()=>{
  assertAccentSample(checkTaskAnswer);
});

test("pack 4: spelling rows have one-character holes and independently recomputed keys",()=>{
  assertSpellingSample(checkTaskAnswer);
});

test("pack 4: source references, lexical extraction and punctuation markers remain valid",()=>{
  assertPassageSample(checkTaskAnswer);
});

test("pack 4: retired session IDs stay unavailable while saved answers survive reload",()=>{
  assertRetiredRussianStorage(load,2,4);
});

test("pack 4: optional ё/е equivalence is scoped, other answer rules unchanged",()=>{
  const rule={type:"text",value:"её",caseInsensitive:true,yoEquivalent:true};
  assert.equal(checkTaskAnswer("ЕЕ",rule).correct,true);
  assert.equal(checkTaskAnswer("её",rule).correct,true);
  assert.equal(checkTaskAnswer("его",rule).correct,false);
  assert.equal(checkTaskAnswer("ее",{type:"text",value:"её",caseInsensitive:true}).correct,false);
  assert.equal(checkTaskAnswer("ее",{type:"text",value:"её"}).correct,false);
});
