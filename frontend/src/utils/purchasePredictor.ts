import type {
  CartPathStep,
  PredictionInput,
  PredictionResult,
  PredictorArtifact,
  SparkWeekday,
} from '@/types/predictor';

export const WEEKDAY_OPTIONS: Array<{ label: string; value: SparkWeekday }> = [
  { label: 'Monday', value: 2 },
  { label: 'Tuesday', value: 3 },
  { label: 'Wednesday', value: 4 },
  { label: 'Thursday', value: 5 },
  { label: 'Friday', value: 6 },
  { label: 'Saturday', value: 7 },
  { label: 'Sunday', value: 1 },
];

/**
 * Equivalent to Python's `bisect.bisect_right(cuts, value)`:
 * returns the insertion index after any existing entries <= value.
 */
export function bisectRight(cuts: number[], value: number): number {
  let lo = 0;
  let hi = cuts.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (value < cuts[mid]) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}

/**
 * Pure TypeScript translation of `dashboard/prediction.py::score()`
 * operating on `predictor.json` with deterministic numerical parity.
 */
export function scorePurchase(
  model: PredictorArtifact,
  input: PredictionInput
): PredictionResult {
  const safePrice = Number.isFinite(input.price) && input.price > 0 ? input.price : 0.01;
  const safeHour = Math.max(0, Math.min(23, Math.trunc(input.hour)));

  const categoryKnown = model.categories.includes(input.category);
  const brandKnown = model.brands.includes(input.brand);
  const normalizedCategory = categoryKnown ? input.category : 'Other';
  const normalizedBrand = brandKnown ? input.brand : 'Other';

  const cart: 0 | 1 = input.event === 'cart' ? 1 : 0;
  const weekend: 0 | 1 = input.weekday === 1 || input.weekday === 7 ? 1 : 0;
  const priceBin = bisectRight(model.cuts, safePrice);
  const hourBin = Math.floor(safeHour / 6);
  const logPrice = Math.log1p(safePrice);

  const categoricalFeatures: string[] = [
    String(cart),
    normalizedCategory,
    normalizedBrand,
    String(weekend),
    String(priceBin),
    String(hourBin),
  ];

  const numericFeatures: number[] = [logPrice, safeHour, cart, weekend];
  for (const level of model.onehot[0]) {
    numericFeatures.push(normalizedCategory === level ? 1 : 0);
  }
  for (const level of model.onehot[1]) {
    numericFeatures.push(normalizedBrand === level ? 1 : 0);
  }

  // CART tree traversal with decision path recording
  const tree = model.cart;
  let node = 0;
  const cartPath: CartPathStep[] = [];

  while (tree.left[node] >= 0) {
    const featureIndex = tree.feature[node];
    const threshold = tree.threshold[node];
    const featureValue = numericFeatures[featureIndex];
    const goLeft = featureValue <= threshold;
    cartPath.push({
      nodeId: node,
      featureIndex,
      featureName: model.feature_names[featureIndex] ?? `f_${featureIndex}`,
      featureValue,
      threshold,
      direction: goLeft ? 'left' : 'right',
      nodeProbability: tree.probabilities[node],
    });
    node = goLeft ? tree.left[node] : tree.right[node];
  }

  const cartProb = tree.probabilities[node];

  // Categorical Naive Bayes log-posterior scoring
  const logprob: [number, number] = [model.nb.prior[0], model.nb.prior[1]];
  for (let index = 0; index < categoricalFeatures.length; index++) {
    const levels = model.ordinal[index];
    const foundIdx = levels.indexOf(categoricalFeatures[index]);
    const encoded = foundIdx >= 0 ? foundIdx + 1 : 0;
    logprob[0] += model.nb.likelihood[index][0][encoded];
    logprob[1] += model.nb.likelihood[index][1][encoded];
  }

  const difference = Math.max(-700, Math.min(700, logprob[0] - logprob[1]));
  const nbProb = 1 / (1 + Math.exp(difference));

  return {
    cartProb,
    nbProb,
    cartAboveThreshold: cartProb >= model.thresholds.CART,
    nbAboveThreshold: nbProb >= model.thresholds.NB,
    cartThreshold: model.thresholds.CART,
    nbThreshold: model.thresholds.NB,
    normalizedCategory,
    normalizedBrand,
    categoryMappedToOther: !categoryKnown && input.category !== 'Other',
    brandMappedToOther: !brandKnown && input.brand !== 'Other',
    priceOutOfRange: safePrice < model.price_min || safePrice > model.price_max,
    engineered: {
      logPrice,
      hour: safeHour,
      cart,
      weekend,
      priceBin,
      hourBin,
      numericFeatures,
      categoricalFeatures,
    },
    cartPath,
  };
}
