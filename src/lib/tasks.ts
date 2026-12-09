import { getPublicationDecision, type PublicationCandidate } from "./content-publication";
import { challengePrototypes } from "./content/challenge-bank";
import { ogePrototypes } from "./content/oge-bank";
import { egePrototypes } from "./content/ege-bank";
import type { Exam } from "./navigation";
import { getExamDefinition, type ExamLevel, type ExamPart } from "./exams";
import { type ContentProvenance } from "./content/provenance";
import { basePrototypes } from "./content/base-bank";
import { informaticsPrototypes } from "./content/informatics-bank";
import { physicsPrototypes } from "./content/physics-bank";
import { russianPrototypes } from "./content/russian-bank";
import type { SubjectId } from "./subjects";
import { taskPackageIndex } from "./task-package-index";
import { getTaskView, getMetadataPlacement } from "./task-placement";
import { matchesTaskTaxonomy, type TaxonomyFilters } from "./task-taxonomy";
import { isTaskAvailableToUser } from "./task-bank-availability";
export type { SubjectId } from "./subjects";

export type { Exam } from "./navigation";
export type AnswerRule =
  { type: "number"; value: string } | { type: "set"; values: string[] } | { type: "text"; value: string; caseInsensitive?: boolean; yoEquivalent?: boolean } | { type: "choices"; value: string; ordered: boolean } | { type: "self" };

export type Task = {
  id: string;
  /** Editorial catalogue reference; runtime prototype and grading stay unchanged. */
  editorialPrototypeId?: string;
  originExam?: Pick<Task,"examVersionId"|"examYear"|"examNumber"|"part"|"scoring"|"availability">;
  activeTheoryTopicId?: string;
  placementReview?: {version:string;compatible:boolean;criteriaCompatible:boolean;reason:string};
  requirementsReference?: { url: string; pdfPage: number; year: number; status: "draft-copy-reviewed" };
  publication: PublicationCandidate;
  /** Historical examples remain readable but are not relabelled as current numbered tasks. */
  availability?: "practice" | "history-only";
  provenance: ContentProvenance;
  topicId: string;
  prototypeId: string;
  examType: [Exam];
  subjectId: SubjectId;
  level: ExamLevel | null;
  examNumber: number | null;
  examYear: number;
  examVersionId: string;
  /** null means a fundamental school example, not an official numbered prototype. */
  part: ExamPart | null;
  difficulty: "foundation" | "standard" | "advanced";
  answerFormat: "number" | "set" | "text" | "extended";
  resources?: { name: string; content: string }[];
  /** Entry restrictions for a named exam attempt; ordinary practice stays compatible. */
  examEntryFormat?: "digit-sequence";
  source: {
    kind: "author";
    label: string;
    revision: number;
  };
  scoring: {
    status: "project-config" | "verified" | "pending-official-verification" | "not-applicable";
    maxPrimaryScore: number | null;
  };
  /** Historical event compatibility only; never used for selecting tasks. */
  legacyExamTypes?: Exam[];
  title: string;
  prompt: string;
  conditionLatex?: string;
  diagram?: { type: "right-triangle"; adjacent: number; opposite: number } | {
    /** Inline, coordinate-based drawing for authored number-line problems. */
    type: "number-line";
    min: number;
    max: number;
    step: number;
    points?: { label: string; value: number }[];
    interval?: { label: string; from: number; to: number; fromClosed?: boolean; toClosed?: boolean };
  };
  answerRule: AnswerRule;
  solution: { text: string; latex?: string }[];
  answerDisplay: string;
  /** Author-written check list, never labelled as official assessment criteria. */
  selfCheckNotes?: string[];
  criteriaSourceUrl?: string;
  /** Shared original statement for a coherent group, such as ОГЭ 1–5. */
  sharedConditionId?: string;
};

/** Task topics may exist before a corresponding theory article is published. */
export const taskTopicLabels: Record<string, string> = {
  "oge-math-n10": "Вероятность",
  "trigonometric-equations": "Тригонометрические уравнения",
  "number-theory": "Теория чисел",
};

export const prototypes = [
  {
    id: "fraction-arithmetic",
    topicId: "fractions",
    title: "Сложение и вычитание дробей",
  },
  {
    id: "decimal-arithmetic",
    topicId: "decimals",
    title: "Действия с десятичными дробями",
  },
  {
    id: "percentage-price",
    topicId: "percentages",
    title: "Проценты и изменение цены",
  },
  {
    id: "linear-basic",
    topicId: "linear-equations",
    title: "Линейные уравнения",
  },
  {
    id: "quadratic-roots",
    topicId: "quadratic-equations",
    title: "Корни квадратного уравнения",
  },
  {
    id: "powers-and-roots",
    topicId: "powers-roots",
    title: "Степени и квадратные корни",
  },
  {
    id: "triangle-sine",
    topicId: "geometry",
    title: "Синус в прямоугольном треугольнике",
  },
  {
    id: "exponential-equation",
    topicId: "powers-roots",
    title: "Простейшие показательные уравнения",
  },
  {
    id: "classical-probability",
    topicId: "probability",
    title: "Равновозможные исходы",
  },
  { id: "quadratic-extended", topicId: "quadratic-equations", title: "Уравнение с развёрнутым решением" },
  { id: "trig-extended", topicId: "trigonometric-equations", title: "Тригонометрическое уравнение и отбор корней" },
  { id: "geometry-extended", topicId: "geometry", title: "Геометрическое доказательство и вычисление" },
  { id: "integer-pairs-extended", topicId: "number-theory", title: "Уравнение в натуральных числах" },
  ...ogePrototypes,
  ...egePrototypes,
  ...challengePrototypes,
  ...basePrototypes,
];
export const tasks: Task[] = [];

/** The original maths array/order stays untouched; universal practice opts into this bank. */
export const practiceBank: Task[] = [...tasks];
export const practicePrototypes = [...prototypes, ...informaticsPrototypes, ...physicsPrototypes, ...russianPrototypes];

/** Approval is evaluated once for this immutable bundled revision, not per filter row. */
const selectableTasks = practiceBank.filter((task) => task.publication.id === task.id && getPublicationDecision(task.publication).allowed);

export type PracticeTaskFilter = TaxonomyFilters & {
  publicOnly?: boolean;
  examType: Exam;
  subjectId?: SubjectId;
  level?: ExamLevel | null;
  examNumber?: number;
  topicId?: string;
  prototypeId?: string;
  part?: ExamPart;
};

type SelectionRecord = Pick<Task, "id" | "examType" | "subjectId" | "level" | "examNumber" | "topicId" | "prototypeId">;
type SelectionIndex<T> = { direction: Map<string,T[]>; number: Map<string,T[]>; topic: Map<string,T[]>; prototype: Map<string,T[]> };
const directionKey = (t: {examType: Exam; subjectId: SubjectId; level: ExamLevel|null}) => JSON.stringify([t.examType,t.subjectId,t.level]);
function indexSelections<T extends SelectionRecord>(items: readonly T[], number: (item:T)=>number|null): SelectionIndex<T> {
  const index:SelectionIndex<T>={direction:new Map(),number:new Map(),topic:new Map(),prototype:new Map()};
  const add=(map:Map<string,T[]>,key:string,item:T)=>{const group=map.get(key);if(group)group.push(item);else map.set(key,[item]);};
  for(const item of items){
    const key=directionKey({examType:item.examType[0],subjectId:item.subjectId,level:item.level});
    add(index.direction,key,item);add(index.number,JSON.stringify([key,number(item)]),item);
    add(index.topic,JSON.stringify([key,item.topicId]),item);add(index.prototype,JSON.stringify([key,item.prototypeId]),item);
  }
  return index;
}
function selectionPool<T>(index:SelectionIndex<T>,definition: {examType:Exam;subjectId:SubjectId;level:ExamLevel|null},filter:PracticeTaskFilter):readonly T[]{
  const key=directionKey(definition);
  return filter.prototypeId?index.prototype.get(JSON.stringify([key,filter.prototypeId]))??[]
    :filter.examNumber!==undefined?index.number.get(JSON.stringify([key,filter.examNumber]))??[]
    :filter.topicId?index.topic.get(JSON.stringify([key,filter.topicId]))??[]:index.direction.get(key)??[];
}
// Build-pinned metadata only, with references to the existing registry, not copied conditions.
const packageMetadata=taskPackageIndex.flatMap(p=>p.tasks);
const packageMetadataById=new Map(packageMetadata.map(t=>[t.id,t]));
const metadataSelections=indexSelections(packageMetadata.filter(t=>getMetadataPlacement(t).available),t=>getMetadataPlacement(t).number);
let selectableRevision=-1, selectableSelections:SelectionIndex<Task>;
function loadedSelections(){
  if(selectableRevision!==selectableTasks.length){
    selectableSelections=indexSelections(selectableTasks.map(getTaskView).filter(t=>t.availability!=="history-only"),t=>t.examNumber);
    selectableRevision=selectableTasks.length;
  }
  return selectableSelections;
}
// Presentation query cache, invalidated by actual append-only registration; never persisted.
const candidateQueries=new Map<string,readonly string[]>();
let candidateRevision=-1;

/** Never replace an empty selection with another exam, level, number or topic. */
export function getPracticeTasks(filter: PracticeTaskFilter): Task[] {
  const definition = getExamDefinition(filter);
  if (!definition?.available) return [];
  if (
    filter.examNumber !== undefined &&
    !definition.numbers.some((entry) => entry.number === filter.examNumber)
  )
    return [];
  return selectionPool(loadedSelections(),definition,filter).filter(
    (task) =>
      task.examType[0] === definition.examType &&
      task.subjectId === definition.subjectId &&
      task.level === definition.level &&
      task.availability !== "history-only" &&
      (!filter.publicOnly || isTaskAvailableToUser(task)) &&
      (filter.examNumber === undefined ||
        task.examNumber === filter.examNumber) &&
      (!filter.topicId || task.topicId === filter.topicId) &&
      (!filter.prototypeId || task.prototypeId === filter.prototypeId) && (!filter.part || task.part === filter.part) && matchesTaskTaxonomy(task,filter),
  );
}

/** Tiny metadata counts include unloaded approved items, never fake Task objects. */
export function getPracticeTaskIds(filter: PracticeTaskFilter): string[] {
  // Callers own mutable session arrays; never expose the cached identity list.
  return [...practiceCandidateIds(filter)];
}
function practiceCandidateIds(filter:PracticeTaskFilter):readonly string[]{
  const definition = getExamDefinition(filter);
  if (!definition?.available || (filter.examNumber !== undefined && !definition.numbers.some(n=>n.number===filter.examNumber))) return [];
  if(candidateRevision!==selectableTasks.length){candidateQueries.clear();candidateRevision=selectableTasks.length;}
  const key=JSON.stringify([definition.id,filter.examNumber,filter.topicId,filter.prototypeId,filter.part,filter.subtypeId,filter.taxonomyTopicId,filter.subtopicId,filter.sourceCategoryId,filter.publicOnly]);
  const cached=candidateQueries.get(key);
  if(cached){candidateQueries.delete(key);candidateQueries.set(key,cached);return cached;}
  // Stable order does not depend on which shard happened to arrive first.
  const ids=[...getPracticeTasks(filter).filter(t=>!packageMetadataById.has(t.id)).map(t=>t.id), ...selectionPool(metadataSelections,definition,filter).filter((t) =>
    t.examType[0] === filter.examType && t.subjectId === (filter.subjectId ?? "math") &&
    getMetadataPlacement(t).available && (filter.examNumber === undefined || getMetadataPlacement(t).number === filter.examNumber) &&
    (!filter.topicId || t.topicId === filter.topicId) && (!filter.prototypeId || t.prototypeId === filter.prototypeId) &&
    (!filter.part || definition.numbers.find(n=>n.number===getMetadataPlacement(t).number)?.part===filter.part) &&
    t.level === definition.level && (!filter.publicOnly || isTaskAvailableToUser(t)) && matchesTaskTaxonomy(t,filter)).map(t=>t.id)];
  candidateQueries.set(key,ids);
  if(candidateQueries.size>256)candidateQueries.delete(candidateQueries.keys().next().value!);
  return ids;
}
export function getPracticeTaskCount(filter: PracticeTaskFilter): number {
  return practiceCandidateIds(filter).length;
}

let viewBank: Task[] = [], viewLength=-1;
/** Cached derived view, never a second stored bank or a mutation of source tasks. */
export function getPracticeBankView(): Task[] {
  if(viewLength!==practiceBank.length){viewBank=practiceBank.map(getTaskView);viewLength=practiceBank.length;}
  return viewBank;
}

/** Called only after verification against the build-pinned shard digest. Append-only. */
export function registerTaskPackage(items: Task[]): void {
  if (!Array.isArray(items) || items.some((t) => {const m=packageMetadataById.get(t.id);return !m || m.subjectId !== t.subjectId || m.examNumber !== t.examNumber || m.examType[0] !== t.examType[0] ||
    t.publication?.id !== t.id || !getPublicationDecision(t.publication).allowed;})) throw Error("Unapproved task package");
  const seen = new Set(practiceBank.map((t) => t.id));
  for (const task of items) if (!seen.has(task.id)) {
    practiceBank.push(task); selectableTasks.push(task); seen.add(task.id);
    if (!practicePrototypes.some(p=>p.id===task.prototypeId)) practicePrototypes.push({id:task.prototypeId,topicId:task.topicId,title:task.title});
  }
}

type Rational = { numerator: bigint; denominator: bigint };
const zero = BigInt(0);
const one = BigInt(1);
const ten = BigInt(10);

function gcd(a: bigint, b: bigint): bigint {
  a = a < zero ? -a : a;
  b = b < zero ? -b : b;
  while (b !== zero) [a, b] = [b, a % b];
  return a;
}

function rational(numerator: bigint, denominator: bigint): Rational | null {
  if (denominator === zero) return null;
  if (denominator < zero) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = gcd(numerator, denominator);
  return { numerator: numerator / divisor, denominator: denominator / divisor };
}

function parseDecimal(input: string): Rational | null {
  const value = input.trim().replace(/−/g, "-").replace(/,/g, ".");
  if (value.length > 128 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))
    return null;
  const negative = value.startsWith("-");
  const unsigned = value.replace(/^[+-]/, "");
  const [whole = "", decimals = ""] = unsigned.split(".");
  const numerator = BigInt((whole || "0") + decimals) * (negative ? -one : one);
  return rational(numerator, ten ** BigInt(decimals.length));
}

function parseRational(input: string): Rational | null {
  if (typeof input !== "string" || input.length > 256) return null;
  const parts = input.split("/");
  if (parts.length === 1) return parseDecimal(parts[0]);
  if (parts.length !== 2) return null;
  const numerator = parseDecimal(parts[0]);
  const denominator = parseDecimal(parts[1]);
  if (!numerator || !denominator) return null;
  return rational(
    numerator.numerator * denominator.denominator,
    numerator.denominator * denominator.numerator,
  );
}

function rationalKey(value: Rational): string {
  return `${value.numerator}/${value.denominator}`;
}

/** Exact comparison: 4/5 and 0,8 match, but a nearby rounded decimal does not. */
export function checkTaskAnswer(
  input: string,
  rule: AnswerRule,
): { valid: boolean; correct: boolean; message?: string } {
  if (rule.type === "self") {
    return { valid: false, correct: false, message: "Развёрнутое решение оценивается самостоятельно, без автоматической проверки." };
  }
  if (typeof input !== "string" || input.length > 1024) {
    return {
      valid: false,
      correct: false,
      message: "Ответ слишком длинный. Запишите число или дробь.",
    };
  }
  if (rule.type === "number") {
    const answer = parseRational(input);
    if (!answer)
      return {
        valid: false,
        correct: false,
        message: "Введите число или обыкновенную дробь.",
      };
    const expected = parseRational(rule.value);
    return {
      valid: true,
      correct:
        expected !== null && rationalKey(answer) === rationalKey(expected),
    };
  }

  if (rule.type === "choices") {
    const digits = input.trim();
    if (!/^[1-9]+$/.test(digits)) return { valid: false, correct: false, message: "Запишите номера подряд, без пробелов и разделителей." };
    if (!rule.ordered && new Set(digits).size !== digits.length) return { valid: false, correct: false, message: "Каждый номер укажите только один раз." };
    const key = (value: string) => rule.ordered ? value : [...value].sort().join("");
    return { valid: true, correct: key(digits) === key(rule.value) };
  }

  if (rule.type === "text") {
    const normalize = (value: string) => {
      const text = value.normalize("NFC").trim().replace(/\s+/g, " ");
      const cased = rule.caseInsensitive ? text.toLocaleLowerCase("ru") : text;
      return rule.yoEquivalent ? cased.replace(/ё/g, "е").replace(/Ё/g, "Е") : cased;
    };
    if (!input.trim()) return { valid: false, correct: false, message: "Введите ответ в формате, указанном в условии." };
    return { valid: true, correct: normalize(input) === normalize(rule.value) };
  }

  const trimmed = input.trim();
  const unwrapped =
    trimmed.startsWith("{") && trimmed.endsWith("}")
      ? trimmed.slice(1, -1)
      : trimmed;
  const answers = unwrapped.split(";").map(parseRational);
  if (answers.some((answer) => answer === null)) {
    return {
      valid: false,
      correct: false,
      message: "Запишите все корни через точку с запятой.",
    };
  }
  const answerKeys = answers.map((answer) => rationalKey(answer!));
  if (new Set(answerKeys).size !== answerKeys.length) {
    return {
      valid: false,
      correct: false,
      message: "Каждый корень запишите один раз.",
    };
  }
  const expected = rule.values.map(parseRational);
  const expectedKeys = expected
    .filter((value) => value !== null)
    .map(rationalKey)
    .sort();
  return {
    valid: true,
    correct:
      expectedKeys.length === rule.values.length &&
      answerKeys.length === expectedKeys.length &&
      answerKeys.sort().every((value, index) => value === expectedKeys[index]),
  };
}
