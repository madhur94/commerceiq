/**
 * CommerceIQ Data Contracts — Client-Side Purchase Predictor
 * Grounded in results/completion/predictor.json and dashboard/prediction.py.
 */

export type FirstEventAction = 'view' | 'cart';

/**
 * Spark F.dayofweek convention: 1=Sunday, 2=Monday, ..., 7=Saturday.
 */
export type SparkWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface PredictorCartTree {
  left: number[];
  right: number[];
  feature: number[];
  threshold: number[];
  probabilities: number[];
}

export interface PredictorNaiveBayes {
  prior: [number, number];
  likelihood: number[][][];
}

export interface PredictorArtifact {
  brands: string[];
  categories: string[];
  cuts: number[];
  ordinal: string[][];
  onehot: [string[], string[]];
  feature_names: string[];
  cart: PredictorCartTree;
  nb: PredictorNaiveBayes;
  thresholds: {
    CART: number;
    NB: number;
  };
  price_min: number;
  price_max: number;
}

export interface PredictionInput {
  price: number;
  hour: number;
  weekday: SparkWeekday;
  event: FirstEventAction;
  category: string;
  brand: string;
}

export interface CartPathStep {
  nodeId: number;
  featureIndex: number;
  featureName: string;
  featureValue: number;
  threshold: number;
  direction: 'left' | 'right';
  nodeProbability: number;
}

export interface PredictionResult {
  cartProb: number;
  nbProb: number;
  cartAboveThreshold: boolean;
  nbAboveThreshold: boolean;
  cartThreshold: number;
  nbThreshold: number;
  normalizedCategory: string;
  normalizedBrand: string;
  categoryMappedToOther: boolean;
  brandMappedToOther: boolean;
  priceOutOfRange: boolean;
  engineered: {
    logPrice: number;
    hour: number;
    cart: 0 | 1;
    weekend: 0 | 1;
    priceBin: number;
    hourBin: number;
    numericFeatures: number[];
    categoricalFeatures: string[];
  };
  cartPath: CartPathStep[];
}

export interface GoldenParityFixture {
  input: PredictionInput;
  expected: {
    cartProb: number;
    nbProb: number;
  };
}
