import assert from "node:assert/strict";

// Original equations following the first four structural models of OGE no. 9.
// Each row is constructed around a chosen integer root; the other side is
// derived from that root, then verified again by direct substitution.
const simpleRows = [
  [4, 3, -2, 5], [-7, 5, 2, -3], [11, -4, 3, 2], [-2, 7, -1, 4],
  [9, -3, -5, -6], [6, 2, -4, -7], [-10, -2, 1, 8], [1, 8, 3, -5],
  [-5, -6, -2, 9], [12, 4, -3, -4],
];

// a*x+b=c*x+d, with all four coefficients represented as rational numbers.
// The final column is the chosen root; d is calculated exactly below.
const fractionRows = [
  [[1, 2], [1, 1], [1, 4], 8],
  [[2, 3], [-1, 1], [1, 6], 6],
  [[-1, 4], [3, 1], [1, 2], 4],
  [[3, 5], [-2, 1], [1, 10], 10],
  [[1, 6], [5, 1], [-1, 3], -6],
  [[5, 8], [-3, 1], [1, 8], 16],
  [[-2, 5], [1, 1], [1, 5], 5],
  [[3, 4], [2, 1], [-1, 4], -3],
  [[1, 3], [-2, 1], [5, 6], 12],
  [[-3, 10], [4, 1], [1, 5], -8],
];

// a+b(c+d*x)=e*x+f. f is calculated from the selected root.
const bracketRows = [
  [3, 2, 4, 1, 1, 5], [-1, 3, -2, 2, 4, -3], [8, -2, 5, -1, 3, 4],
  [1, -3, 2, 2, -2, 7], [-4, 2, -3, -2, 1, -1],
  [5, -4, -1, 1, 2, -6], [2, 5, 1, -1, -3, 8],
  [-3, -2, -4, -1, 1, 9], [6, 3, -2, 1, -2, -8],
  [-5, -3, 1, -2, 4, 10],
];

// (x+a)^2=(x+b)^2; a and b are different, so there is one root.
const squareRows = [
  [12, 6], [11, 3], [9, 1], [5, 1], [7, -5],
  [2, -4], [2, -8], [2, -12], [-3, -11], [-3, -15],
];

const prompts = [
  "Определите число x, при котором равенство выполняется.",
  "Какое значение x удовлетворяет данному уравнению?",
  "Найдите единственный корень записанного уравнения.",
  "Решите уравнение и запишите значение x.",
  "Укажите число, превращающее равенство в верное.",
  "Найдите значение неизвестного x.",
  "Чему равен корень этого уравнения?",
  "Вычислите x из данного равенства.",
  "Определите корень, не округляя результат.",
  "Найдите x и запишите только полученное число.",
];

const gcd = (a, b) => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
};
const rat = (n, d = 1) => {
  n = BigInt(n);
  d = BigInt(d);
  assert.notEqual(d, 0n);
  if (d < 0n) [n, d] = [-n, -d];
  const divisor = gcd(n, d);
  return [n / divisor, d / divisor];
};
const add = (a, b) => rat(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const subtract = (a, b) => rat(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const multiply = (a, b) => rat(a[0] * b[0], a[1] * b[1]);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const plain = ([n, d]) => d === 1n ? `${n}` : `${n}/${d}`;
const asNumbers = ([n, d]) => [Number(n), Number(d)];

const signedNumber = n => n < 0 ? `-${-n}` : `+${n}`;
const xTerm = n => {
  assert.notEqual(n, 0);
  return `${n < 0 ? "-" : "+"}${Math.abs(n) === 1 ? "" : Math.abs(n)}x`;
};
const innerLinear = (constant, coefficient) => `${constant}${xTerm(coefficient)}`;
const coefficientX = ([numerator, denominator]) => {
  const negative = numerator < 0n;
  const abs = negative ? -numerator : numerator;
  const body = denominator === 1n
    ? `${abs === 1n ? "" : abs}x`
    : `\\frac{${abs === 1n ? "" : abs}x}{${denominator}}`;
  return `${negative ? "-" : ""}${body}`;
};
const signedRational = ([numerator, denominator]) => {
  if (numerator === 0n) return "";
  const abs = numerator < 0n ? -numerator : numerator;
  return `${numerator < 0n ? "-" : "+"}${denominator === 1n ? abs : `\\frac{${abs}}{${denominator}}`}`;
};
const shiftedX = shift => shift === 0 ? "x" : `x${signedNumber(shift)}`;
const spec = (kind, index, conditionLatex, root, solution, batchParameters) => ({
  kind,
  editorialPrototypeId: `oge36-n9-${kind}`,
  conditionLatex,
  prompt: prompts[index],
  answerDisplay: String(root),
  solution: solution.map(text => ({text})),
  batchParameters,
});

function simpleSpecs() {
  return simpleRows.map(([a, b, d, root], index) => {
    const c = a + (b - d) * root;
    const coefficient = b - d;
    assert.notEqual(b * d * coefficient, 0);
    assert.equal(a + b * root, c + d * root);
    return spec("linear-simple", index, `${a}${xTerm(b)}=${c}${xTerm(d)}`, root, [
      `Переносим слагаемые с x влево, числа вправо: (${b} − ${d})x = ${c} − (${a}).`,
      `После приведения получаем ${coefficient}x = ${c - a}. Коэффициент ${coefficient} не равен нулю.`,
      `Делим обе части на ${coefficient}: x = ${root}.`,
      `Проверка подстановкой: обе стороны исходного равенства равны ${a + b * root}.`,
    ], {a, b, c, d, root});
  });
}

function fractionSpecs() {
  return fractionRows.map(([rawA, rawB, rawC, root], index) => {
    const a = rat(...rawA), b = rat(...rawB), c = rat(...rawC);
    const slope = subtract(a, c);
    assert.notEqual(slope[0], 0n);
    const d = add(b, multiply(slope, rat(root)));
    const left = add(multiply(a, rat(root)), b);
    const right = add(multiply(c, rat(root)), d);
    assert.ok(same(left, right));
    const latex = `${coefficientX(a)}${signedRational(b)}=${coefficientX(c)}${signedRational(d)}`;
    return spec("linear-fraction-coefficients", index, latex, root, [
      `Переносим слагаемые с x влево, остальные вправо: (${plain(a)} − (${plain(c)}))x = ${plain(d)} − (${plain(b)}).`,
      `Приводим дробные коэффициенты к общему знаменателю: ${plain(slope)}x = ${plain(subtract(d, b))}.`,
      `Так как ${plain(slope)} ≠ 0, делим и получаем x = ${root}.`,
      `Проверка подстановкой: обе части исходного равенства равны ${plain(left)}.`,
    ], {a: asNumbers(a), b: asNumbers(b), c: asNumbers(c), d: asNumbers(d), root});
  });
}

function bracketSpecs() {
  return bracketRows.map(([a, b, c, d, e, root], index) => {
    const expandedConstant = a + b * c;
    const expandedCoefficient = b * d;
    const coefficient = expandedCoefficient - e;
    const f = expandedConstant + coefficient * root;
    assert.notEqual(b * d * e * coefficient, 0);
    assert.equal(a + b * (c + d * root), e * root + f);
    const beforeBracket = b < 0 ? `-${Math.abs(b)}` : `+${b}`;
    const latex = `${a}${beforeBracket}\\left(${innerLinear(c, d)}\\right)=${e}x${signedNumber(f)}`;
    return spec("linear-brackets", index, latex, root, [
      `Раскрываем скобки: ${a} + (${b})·(${c} + ${d}x) = ${expandedConstant} + ${expandedCoefficient}x.`,
      `После переноса получаем (${expandedCoefficient} − (${e}))x = ${f} − (${expandedConstant}), то есть ${coefficient}x = ${f - expandedConstant}.`,
      `Коэффициент ${coefficient} не равен нулю, поэтому x = ${root}.`,
      `Проверка в исходном уравнении: левая и правая части равны ${a + b * (c + d * root)}.`,
    ], {a, b, c, d, e, f, root});
  });
}

function squareSpecs() {
  return squareRows.map(([a, b], index) => {
    const sum = a + b;
    const difference = a - b;
    assert.notEqual(difference, 0);
    assert.ok(sum % 2 === 0);
    const root = -sum / 2;
    const square = (root + a) ** 2;
    assert.equal(square, (root + b) ** 2);
    return spec("equality-of-squares", index,
      `\\left(${shiftedX(a)}\\right)^2=\\left(${shiftedX(b)}\\right)^2`, root, [
        `Переносим правую часть влево и раскладываем разность квадратов: (${difference})(2x + (${sum})) = 0.`,
        `Так как ${difference} ≠ 0, остаётся уравнение 2x + (${sum}) = 0.`,
        `Следовательно, 2x = ${-sum}, откуда x = ${root}.`,
        `Проверка подстановкой: квадрат каждого выражения равен ${square}.`,
      ], {a, b, root});
  });
}

export function linearSpecs() {
  const result = [...simpleSpecs(), ...fractionSpecs(), ...bracketSpecs(), ...squareSpecs()];
  assert.equal(result.length, 40);
  assert.equal(new Set(result.map(item => item.conditionLatex)).size, 40);
  return result;
}
