export interface PipelineStageRecord {
  stage_id: number;
  title: string;
  short_name: string;
  phase: string;
  technology: string;
  input_source: string;
  output_target: string;
  records_in: number;
  records_out: number;
  byte_size: string;
  partitions: number;
  summary: string;
  key_transformations: string[];
  limitations: string[];
  related_view: string;
}

export interface CleaningRemovalItem {
  cause: string;
  records_removed: number;
  share_of_removals_percent: number;
  share_of_raw_dataset_percent: number;
  rule_type: string;
  description: string;
}

export interface CategoricalMissingnessItem {
  field: string;
  missing_count: number;
  missing_percent: number;
  handling_strategy: string;
  impact: string;
}

export interface DeduplicationAuditInfo {
  sample_audit_size: number;
  sample_duplicates_found: number;
  sample_duplicate_rate_percent: number;
  random_1pct_sample_size?: number;
  random_1pct_duplicates_found?: number;
  random_1pct_duplicate_rate_percent?: number;
  full_data_action: string;
  methodological_caveat: string;
}

export interface CleaningPipelineStep {
  step: number;
  name: string;
  input_count: number;
  output_count: number;
  delta: number;
  notes: string;
}

export interface CleaningAuditData {
  summary: {
    raw_records: number;
    cleaned_records: number;
    net_removed_records: number;
    retention_rate_percent: number;
    removal_rate_percent: number;
    audit_period: string;
    cleaning_engine: string;
  };
  removals_breakdown: CleaningRemovalItem[];
  categorical_missingness: CategoricalMissingnessItem[];
  deduplication_audit: DeduplicationAuditInfo;
  cleaning_pipeline_stages: CleaningPipelineStep[];
}

export interface DataLineageArtifact {
  artifact_id: string;
  display_name: string;
  source_filename: string;
  storage_path: string;
  format: string;
  research_phase: string;
  record_count: number | string;
  byte_size: string;
  transformation_description: string;
  input_dependencies: string[];
  output_dependencies: string[];
  related_views: string[];
  verification_status: 'verified' | 'derived' | 'baseline';
  known_caveats: string[];
}

export interface GalleryVisualizationItem {
  id: string;
  title: string;
  category:
    | 'Event Behavior'
    | 'Revenue & Temporal'
    | 'Product & Category'
    | 'Brand Concentration'
    | 'Customer Distributions'
    | 'Statistical Relationships';
  phase: string;
  plot_type: string;
  image_url: string;
  source_file: string;
  data_source: string;
  interactive_type?: 'echarts_reimplementation';
  analytical_interpretation: string;
  research_significance: string;
  caveats: string;
}

export interface MethodologyStepRecord {
  step_number: number;
  title: string;
  phase_label: string;
  summary: string;
  key_points: string[];
  technical_details: string[];
  related_route: string;
}

export type MethodologyStep = MethodologyStepRecord;

export interface TreemapNodeRecord {
  id: string;
  label: string;
  parent: string;
  value: number;
}

export interface ProductBubbleRecord {
  product_rank: number;
  product_label: string;
  purchases: number;
  revenue: number;
  unique_buyers: number;
  average_price: number;
}


// --- Batch 3: Exact Phase 6 Audit & Preprocessing Extension ---

export interface ExactDuplicateAudit {
  duplicate_groups: number;
  extra_rows: number;
  columns: string[];
  input: string;
  seconds: number;
}

export interface Phase6QualitySnapshot {
  rows: number;
  nonpositive_prices: number;
  purchase_events: number;
  revenue: number;
  unknown_category: number;
  first_timestamp_utc: string;
  last_timestamp_utc: string;
  input: string;
  columns: string[];
}

export interface SavedHdfsModelVerification {
  output: string;
  rows: number;
  distinct_users: number;
  columns: string[];
  clusters?: Array<{ cluster: number; count: number }>;
}

export interface CompletionVerificationSummary {
  fixture_cases: number;
  rows_checked: number;
  mining_comparison_scenarios: number;
  classifiers_checked: number;
  cluster_methods_checked: number;
  tests: string[];
  runtime: {
    python: string;
    numpy: string;
    pandas: string;
    scipy: string;
    'scikit-learn': string;
    spark_master: string;
  };
}

export interface BinSmoothingRecord {
  scheme: 'Equal width' | 'Equal frequency';
  requested_bins: number;
  actual_bins: number;
  smoothing: 'mean' | 'median' | 'boundary';
  mean_absolute_change: number;
  root_mean_square_change: number;
  variance_ratio: number;
}

export interface PriceSmoothingCheck {
  sample: number;
  lower_fence: number;
  upper_fence: number;
  clipped_records: number;
  original_skew: number;
  clipped_skew: number;
  log_skew: number;
  sqrt_skew: number;
}

export interface StemLeafRow {
  stem: number;
  leaf: number;
}

export interface DailyHaarRecord {
  event_date: string;
  purchase_events: number;
  total_revenue: number;
  haar_top_quarter: number;
}

export interface WaveletMetrics {
  days: number;
  coefficients: number;
  retained: number;
  reconstruction_rmse: number;
}

export interface SessionCubeRow {
  period: string;
  category: string;
  sessions: number;
  later_purchases: number;
  avg_first_price: number;
}

export interface CategoryDimensionRow {
  category: string;
  category_key: number;
}

export interface PreprocessingBundle {
  exactAudit: ExactDuplicateAudit;
  quality: Phase6QualitySnapshot;
  existingModels: SavedHdfsModelVerification[];
  verification: CompletionVerificationSummary;
  binSmoothing: BinSmoothingRecord[];
  priceSmoothingChecks: PriceSmoothingCheck;
  priceStemLeaf: StemLeafRow[];
  dailyHaar: DailyHaarRecord[];
  waveletMetrics: WaveletMetrics;
  sessionCube: SessionCubeRow[];
  categoryDimension: CategoryDimensionRow[];
}
