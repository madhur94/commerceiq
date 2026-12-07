/**
 * CommerceIQ Data Contracts — Machine Learning, PCA, Clustering, Classification, Evolution & Neural Networks
 * Grounded in verified project documentation and results/completion/ artifacts.
 */

export interface PCAComponentRecord {
  component: 'PC1' | 'PC2' | 'PC3' | 'PC4' | 'PC5' | 'PC6' | 'PC7';
  explained_variance_percent: number;
  cumulative_variance_percent: number;
  primary_interpretation: string;
}

export interface KMeansClusterProfile {
  cluster_id: 0 | 1;
  cluster_name: string;
  user_count: number;
  share_percent: number;
  average_events: number;
  average_views: number;
  average_carts: number;
  average_purchases: number;
  average_revenue: number;           // Average purchase-event value in monetary units
  average_sessions: number;
  unique_products: number;
  behavior_summary: string;
}

export interface KMeansExperimentScore {
  experiment_name: string;
  clusters_k: number;
  outlier_excluded: boolean;
  population_size: number;
  silhouette_score: number;
  is_selected: boolean;
  notes: string;
}

// --- Batch 5: Classification & Evaluation ---

export interface PredictionCohortSplit {
  split: string;
  sessions: number;
  positives: number | null;
  positive_rate: number | null;
  first_event: string | null;
  last_event: string | null;
}

export interface ClassifierMetricRow {
  model: string;
  threshold: number;
  validation_ap: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  specificity: number;
  roc_auc: number;
  average_precision: number;
  tn: number;
  fp: number;
  fn: number;
  tp: number;
  seconds: number;
}

export interface RocPoint {
  model: string;
  fpr: number;
  tpr: number;
}

export interface PrPoint {
  model: string;
  recall: number;
  precision: number;
}

export interface ClassificationBundle {
  predictionCohort: PredictionCohortSplit[];
  classifierMetrics: ClassifierMetricRow[];
  rocPoints: RocPoint[];
  prPoints: PrPoint[];
  cartRulesText: string;
}

// --- Batch 5: Evolutionary Computation & Neural Networks ---

export interface GaTraceRow {
  generation: number;
  best_fitness: number;
  mean_fitness: number;
  selected_features: number;
  schema: string;
  schema_instances: number;
  expected_after_selection: number;
  expected_survival_bound: number;
}

export interface GaFeatureRow {
  feature: string;
  selected: boolean;
}

export interface EvoTreeTraceRow {
  generation: number;
  fitness: number;
  validation_ap: number;
  depth: number;
}

export interface LcsHistoryRow {
  step: number;
  mean_detector_strength: number;
  mean_action_strength: number;
}

export interface LcsCreditTraceRow {
  step: number;
  detector: string;
  message: number;
  outcome: number;
  action: number;
  first_bid: number;
  second_bid: number;
  payoff: number;
  first_strength: number;
  second_strength: number;
}

export interface NeuralTraceRow {
  epoch: number;
  validation_weighted_mse: number;
}

export interface NeuralPruningSummary {
  weights_before: number;
  weights_after: number;
  gradient_error: number;
}

export interface LogicGateRow {
  a: number;
  b: number;
  or_gate: number;
  and_gate: number;
  hidden_or: number;
  hidden_and: number;
  xor_gate: number;
}

export interface EvolutionNeuralBundle {
  gaTrace: GaTraceRow[];
  gaFeatures: GaFeatureRow[];
  evoTreeTrace: EvoTreeTraceRow[];
  lcsHistory: LcsHistoryRow[];
  lcsCreditTrace: LcsCreditTraceRow[];
  neuralTrace: NeuralTraceRow[];
  neuralPruning: NeuralPruningSummary;
  logicGates: LogicGateRow[];
}

// --- Batch 6: Sample-Based Clustering, Linkage & Similarity ---

export interface SampleClusterMetric {
  method: string;
  users: number;
  clusters: number;
  noise: number;
  silhouette: number;
  adjusted_rand_vs_sample_kmeans: number;
}

export interface SampleClusterProfile {
  method: string;
  cluster: number;
  users: number;
  avg_events: number;
  avg_purchases: number;
  avg_revenue: number;
  avg_sessions: number;
}

export interface LinkageLifetimeRow {
  linkage: 'single' | 'complete' | 'average';
  clusters: number;
  birth: number;
  death: number;
  lifetime: number;
}

export interface LinkageMergeRow {
  linkage: 'single' | 'complete' | 'average';
  merge: number;
  left: number;
  right: number;
  height: number;
  members: number;
}

export interface TruncatedDendrogramNode {
  name: string;
  nodeId: number;
  height: number;
  members: number;
  isLeaf: boolean;
  children?: TruncatedDendrogramNode[];
}

export interface DbscanGridRow {
  min_points: number;
  epsilon_percentile: number;
  epsilon: number;
  clusters: number;
  core: number;
  border: number;
  noise: number;
  coverage: number;
  cluster_silhouette: number | null;
  selected: boolean;
}

export interface DistanceTraceRow {
  metric: string;
  operands: string;
  value: number;
  unit: string;
}

export interface ClusteringExtensionBundle {
  sampleSize: number;
  clusterMetrics: SampleClusterMetric[];
  clusterProfiles: SampleClusterProfile[];
  linkageLifetimes: LinkageLifetimeRow[];
  lastLinkageMerges: LinkageMergeRow[];
  truncatedDendrograms: {
    single: TruncatedDendrogramNode;
    complete: TruncatedDendrogramNode;
    average: TruncatedDendrogramNode;
  };
  dbscanGrid: DbscanGridRow[];
  distanceTraces: DistanceTraceRow[];
}
