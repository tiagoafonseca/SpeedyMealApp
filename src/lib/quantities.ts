// Parsing, scaling and summing of TheMealDB measures (spec 5.3). Measures keep
// the unit they are written in (no conversion) and are shown in PT-PT.
// Pure module: no React Native imports, so it runs under `node --test`.

/** Written unit, normalized; 'un' is a bare count. */
export type Unit =
  | 'un' | 'g' | 'kg' | 'ml' | 'l' | 'oz' | 'lb'
  | 'cup' | 'tbsp' | 'tsp' | 'clove' | 'tin' | 'slice' | 'pinch' | 'handful' | 'bunch' | 'sprig'
  | 'large' | 'medium' | 'small';

export interface Quantity {
  qty: number;
  unit: Unit;
}

// Words TheMealDB uses → unit. A word not listed here makes the measure unparseable.
const UNIT_WORDS: Record<string, Unit> = {
  '': 'un',
  g: 'g', gr: 'g', gram: 'g', grams: 'g',
  kg: 'kg', kgs: 'kg', kilogram: 'kg', kilograms: 'kg',
  ml: 'ml', millilitre: 'ml', millilitres: 'ml', milliliter: 'ml', milliliters: 'ml',
  l: 'l', litre: 'l', litres: 'l', liter: 'l', liters: 'l',
  oz: 'oz', ounce: 'oz', ounces: 'oz',
  lb: 'lb', lbs: 'lb', pound: 'lb', pounds: 'lb',
  cup: 'cup', cups: 'cup',
  tbsp: 'tbsp', tbs: 'tbsp', tblsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp',
  clove: 'clove', cloves: 'clove',
  tin: 'tin', tins: 'tin', can: 'tin', cans: 'tin',
  slice: 'slice', slices: 'slice',
  pinch: 'pinch', pinches: 'pinch',
  handful: 'handful', handfuls: 'handful',
  bunch: 'bunch', bunches: 'bunch',
  sprig: 'sprig', sprigs: 'sprig',
  large: 'large', medium: 'medium', small: 'small',
};

// PT-PT name of each unit: [singular, plural].
const UNIT_NAMES: Record<Unit, [string, string]> = {
  un: ['', ''],
  g: ['g', 'g'], kg: ['kg', 'kg'], ml: ['ml', 'ml'], l: ['l', 'l'],
  oz: ['onça', 'onças'], lb: ['libra', 'libras'],
  cup: ['chávena', 'chávenas'],
  tbsp: ['colher de sopa', 'colheres de sopa'],
  tsp: ['colher de chá', 'colheres de chá'],
  clove: ['dente', 'dentes'],
  tin: ['lata', 'latas'],
  slice: ['fatia', 'fatias'],
  pinch: ['pitada', 'pitadas'],
  handful: ['mão-cheia', 'mãos-cheias'],
  bunch: ['molho', 'molhos'],
  sprig: ['raminho', 'raminhos'],
  large: ['grande', 'grandes'],
  medium: ['de tamanho médio', 'de tamanho médio'],
  small: ['de tamanho pequeno', 'de tamanho pequeno'],
};

// Measures written without a number.
const PHRASES: Record<string, string> = {
  pinch: 'Pitada',
  'to taste': 'q.b.',
  'to serve': 'Para servir',
  garnish: 'Para decorar',
  'to garnish': 'Para decorar',
  dash: 'Um pouco',
  splash: 'Um pouco',
  handful: 'Mão-cheia',
};

const UNICODE_FRACTIONS: Record<string, string> = {
  '¼': ' 1/4', '½': ' 1/2', '¾': ' 3/4', '⅓': ' 1/3', '⅔': ' 2/3',
};

// "<whole> <num>/<den> <unit words>", each number part optional but not both.
const MEASURE = /^(\d+(?:\.\d+)?)?\s*(?:(\d+)\/(\d+))?\s*([a-z]*)$/;

export function parseMeasure(text: string): Quantity | null {
  const normalized = text.toLowerCase().replace(/[¼½¾⅓⅔]/g, (f) => UNICODE_FRACTIONS[f]).trim();
  const match = normalized.match(MEASURE);
  if (!match) return null;
  const [, whole, num, den, word] = match;
  if (whole === undefined && num === undefined) return null;
  if (den !== undefined && Number(den) === 0) return null;
  const unit = UNIT_WORDS[word];
  if (!unit) return null;
  const qty = Number(whole ?? 0) + (num !== undefined ? Number(num) / Number(den) : 0);
  return { qty, unit };
}

// Round to `decimals` places, drop trailing zeros, use a decimal comma.
function decimal(value: number, decimals: number): string {
  const factor = 10 ** decimals;
  return String(Math.round(value * factor) / factor).replace('.', ',');
}

const FRACTION_GLYPHS: [number, string][] = [
  [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'],
];

// Fractional parts a kitchen amount is rounded to (⅛ only as the smallest amount).
const KITCHEN_STEPS = [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1];

// Scaled amounts like 0,06 or 1,13 cups are rounded to the nearest kitchen
// fraction; a small amount never rounds down to nothing.
function kitchenRound(value: number): number {
  const whole = Math.floor(value);
  const frac = value - whole;
  const step = KITCHEN_STEPS.reduce((best, s) => (Math.abs(frac - s) < Math.abs(frac - best) ? s : best));
  const rounded = whole + step;
  return rounded === 0 && value > 0 ? 1 / 8 : rounded;
}

// Kitchen amounts read better as "1 ½" than "1,5".
function kitchenNumber(value: number): string {
  const whole = Math.floor(value + 1e-9);
  const glyph = FRACTION_GLYPHS.find(([f]) => Math.abs(value - whole - f) < 0.01)?.[1];
  if (!glyph) return String(whole);
  return whole === 0 ? glyph : `${whole} ${glyph}`;
}

const METRIC: Unit[] = ['g', 'kg', 'ml', 'l', 'oz', 'lb'];

export function formatQuantity({ qty, unit }: Quantity): string {
  let number: string;
  let amount = qty;
  if (unit === 'g' || unit === 'ml') number = decimal(qty, 0);
  else if (METRIC.includes(unit)) number = decimal(qty, 2);
  else {
    amount = kitchenRound(qty);
    number = kitchenNumber(amount);
  }
  const [singular, plural] = UNIT_NAMES[unit];
  const name = amount > 1 ? plural : singular;
  return name ? `${number} ${name}` : number;
}

/** Measure in PT-PT as written; text it does not know stays as it is. */
export function translateMeasure(text: string): string {
  const quantity = parseMeasure(text);
  if (quantity) return formatQuantity(quantity);
  return PHRASES[text.trim().toLowerCase()] ?? text;
}

/** Measure for `factor` × the base portions, in its written unit; unparseable text is not scaled. */
export function scaleMeasure(text: string, factor: number): string {
  const quantity = parseMeasure(text);
  if (!quantity) return translateMeasure(text);
  return formatQuantity({ qty: quantity.qty * factor, unit: quantity.unit });
}

// Simple English plurals only ("eggs", "tomatoes"); "glass" stays "glass".
function singular(word: string): string {
  if (word.endsWith('oes')) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

/** Key used to match the same ingredient across recipes (spec 5.3). */
export function ingredientKey(name: string): string {
  return name.trim().toLowerCase().split(/\s+/).map(singular).join(' ');
}
