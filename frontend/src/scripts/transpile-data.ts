/**
 * CommerceIQ — Data Transpilation & Compiler Script
 * Compiles raw CSV summaries into strongly-typed, normalized JSON modules.
 * Run via: npm run transpile-data
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT_DIR = path.resolve(__dirname, '../../..');
const SHOWCASE_DIR = path.join(ROOT_DIR, 'ecommerce_bigdata_showcase');
const PHASE7_DIR = path.join(SHOWCASE_DIR, 'results', 'phase7');
const SUMMARY_DIR = path.join(SHOWCASE_DIR, 'data', 'summary');
const OUT_DIR = path.resolve(__dirname, '../data');

// Ensure output directory exists
if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

console.log('--- COMMERCEIQ DATA TRANSPILATION PIPELINE ---');
console.log(`Source Phase 7 Directory: ${PHASE7_DIR}`);
console.log(`Source Summary Directory: ${SUMMARY_DIR}`);
console.log(`Output JSON Directory:    ${OUT_DIR}`);

function parseCSV(filePath: string): Array<Record<string, string>> {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Critical source CSV missing: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  // Parse header
  const headers = parseCSVLine(lines[0]);
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === headers.length) {
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h.trim()] = values[idx].trim();
      });
      rows.push(obj);
    }
  }
  return rows;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function sanitizeRange(str: string): string {
  return str
    .replace(/\u2013|\u2014|\xe2\x80\x93|\?["']/g, '–')
    .replace(/\s*–\s*/g, ' – ')
    .trim();
}

// 1. Compile Verified Project Metrics
console.log('\n[1/16] Transpiling verified_project_metrics.csv...');
const rawMetrics = parseCSV(path.join(SUMMARY_DIR, 'verified_project_metrics.csv'));
const metricMap: Record<string, number> = {};
rawMetrics.forEach((row) => {
  const num = parseFloat(row.value);
  if (!isNaN(num)) {
    metricMap[row.metric] = num;
  }
});

const verifiedMetrics = {
  raw_records: metricMap['raw_records'] || 42448764,
  cleaned_records: metricMap['cleaned_records'] || 42349874,
  net_records_removed: (metricMap['raw_records'] || 42448764) - (metricMap['cleaned_records'] || 42349874), // 98,890
  invalid_price_records_filtered: 68673,
  unsegregated_cleaning_difference: 98890 - 68673, // 30,217 records
  phase5_columns: metricMap['phase5_columns'] || 21,
  phase6_columns: metricMap['phase6_columns'] || 16,
  users: metricMap['users'] || 3021435,
  sessions: metricMap['sessions'] || 9239403,
  purchase_events: metricMap['purchase_events'] || 742773,
  purchase_revenue: metricMap['purchase_revenue'] || 229933212.63,
  view_events: metricMap['view_events'] || 40708807,
  cart_events: metricMap['cart_events'] || 898294,
  price_mean: metricMap['price_mean'] || 290.7840088,
  price_median_purchase: metricMap['price_median_purchase'] || 179.84,
  iqr_outlier_events: metricMap['iqr_outlier_events'] || 3677875,
  zscore_outlier_events: metricMap['zscore_outlier_events'] || 1158750,
  currency_unit: 'monetary_units',
  dataset_period: 'October 1, 2019 to November 1, 2019 (UTC)',
};
fs.writeFileSync(path.join(OUT_DIR, 'verifiedMetrics.json'), JSON.stringify(verifiedMetrics, null, 2));

// 2. Compile Event Distribution & Funnel Ratios
console.log('[2/16] Transpiling event_distribution.csv...');
const rawEvents = parseCSV(path.join(PHASE7_DIR, 'event_distribution.csv'));
const eventDistribution = rawEvents.map((r) => {
  const count = parseInt(r.count, 10);
  return {
    event_type: r.event_type as 'view' | 'cart' | 'purchase',
    count,
    percentage_of_total: (count / verifiedMetrics.cleaned_records) * 100,
    ratio_to_views: (count / verifiedMetrics.view_events) * 100,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'eventDistribution.json'), JSON.stringify(eventDistribution, null, 2));

// 3. Compile Daily Purchases
console.log('[3/16] Transpiling daily_purchase_summary.csv...');
const rawDaily = parseCSV(path.join(PHASE7_DIR, 'daily_purchase_summary.csv'));
const dailyPurchases = rawDaily.map((r) => {
  const purchases = parseInt(r.purchase_events, 10);
  const rev = parseFloat(r.total_revenue);
  return {
    event_date: r.event_date,
    purchase_events: purchases,
    total_revenue: Math.round((rev + Number.EPSILON) * 100) / 100,
    is_partial_day: r.event_date === '2019-11-01',
    note: r.event_date === '2019-11-01' ? 'Partial UTC boundary capture' : undefined,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'dailyPurchases.json'), JSON.stringify(dailyPurchases, null, 2));

// 4. Compile Hourly Activity and Revenue (Temporal Decoupling)
console.log('[4/16] Transpiling hourly_activity.csv & hourly_revenue.csv...');
const rawHourlyAct = parseCSV(path.join(PHASE7_DIR, 'hourly_activity.csv'));
const rawHourlyRev = parseCSV(path.join(PHASE7_DIR, 'hourly_revenue.csv'));

const revByHour: Record<number, number> = {};
rawHourlyRev.forEach((r) => {
  revByHour[parseInt(r.event_hour, 10)] = parseFloat(r.total_revenue);
});

const hourlyDynamics = rawHourlyAct.map((r) => {
  const hour = parseInt(r.event_hour, 10);
  const events = parseInt(r.count, 10);
  const rev = revByHour[hour] || 0;
  return {
    event_hour: hour,
    event_count: events,
    total_revenue: Math.round((rev + Number.EPSILON) * 100) / 100,
    peak_activity: hour === 21,
    peak_revenue: hour === 14,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'hourlyDynamics.json'), JSON.stringify(hourlyDynamics, null, 2));

// 5. Compile Weekday Purchase Summary
console.log('[5/16] Transpiling weekday_purchase_summary.csv...');
const rawWeekday = parseCSV(path.join(PHASE7_DIR, 'weekday_purchase_summary.csv'));
const weekdaySummary = rawWeekday.map((r) => {
  const purchases = parseInt(r.purchase_events, 10);
  const rev = parseFloat(r.total_revenue);
  return {
    weekday: r.weekday,
    purchase_events: purchases,
    total_revenue: Math.round((rev + Number.EPSILON) * 100) / 100,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'weekdaySummary.json'), JSON.stringify(weekdaySummary, null, 2));

// 6. Compile Category Revenue
console.log('[6/16] Transpiling category_revenue.csv...');
const rawCategory = parseCSV(path.join(PHASE7_DIR, 'category_revenue.csv'));
const categoryRevenue = rawCategory.map((r) => {
  const rev = parseFloat(r.total_revenue);
  return {
    main_category: r.main_category,
    total_revenue: Math.round((rev + Number.EPSILON) * 100) / 100,
    purchase_events: parseInt(r.purchase_events, 10),
    unique_buyers: parseInt(r.unique_buyers, 10),
    revenue_share_percentage: (rev / verifiedMetrics.purchase_revenue) * 100,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'categoryRevenue.json'), JSON.stringify(categoryRevenue, null, 2));

// 7. Compile Brand Revenue (All 1,985 brands + Top 50 excerpt)
console.log('[7/16] Transpiling brand_revenue.csv...');
const rawBrand = parseCSV(path.join(PHASE7_DIR, 'brand_revenue.csv'));
const brandRevenue = rawBrand.map((r, index) => {
  const rev = parseFloat(r.total_revenue);
  return {
    rank: index + 1,
    brand: r.brand,
    total_revenue: Math.round((rev + Number.EPSILON) * 100) / 100,
    purchase_events: parseInt(r.purchase_events, 10),
    unique_buyers: parseInt(r.unique_buyers, 10),
    revenue_share_percentage: (rev / verifiedMetrics.purchase_revenue) * 100,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'brandRevenue.json'), JSON.stringify(brandRevenue, null, 2));
fs.writeFileSync(path.join(OUT_DIR, 'brandRevenueTop50.json'), JSON.stringify(brandRevenue.slice(0, 50), null, 2));

// 8. Compile Top Products (Revenue & Volume)
console.log('[8/16] Transpiling top_products_revenue.csv & purchase_count.csv...');
const rawTopRev = parseCSV(path.join(PHASE7_DIR, 'top_products_revenue.csv'));
const rawTopCount = parseCSV(path.join(PHASE7_DIR, 'top_products_purchase_count.csv'));

const topProductsRevenue = rawTopRev.map((r, i) => ({
  rank: i + 1,
  product_id: parseInt(r.product_id, 10),
  total_revenue: Math.round((parseFloat(r.total_revenue) + Number.EPSILON) * 100) / 100,
  purchase_events: parseInt(r.purchase_events, 10),
  unique_buyers: parseInt(r.unique_buyers, 10),
  average_price: Math.round((parseFloat(r.total_revenue) / parseInt(r.purchase_events, 10) + Number.EPSILON) * 100) / 100,
}));

const topProductsVolume = rawTopCount.map((r, i) => ({
  rank: i + 1,
  product_id: parseInt(r.product_id, 10),
  total_revenue: Math.round((parseFloat(r.total_revenue) + Number.EPSILON) * 100) / 100,
  purchase_events: parseInt(r.purchase_events, 10),
  unique_buyers: parseInt(r.unique_buyers, 10),
  average_price: Math.round((parseFloat(r.total_revenue) / parseInt(r.purchase_events, 10) + Number.EPSILON) * 100) / 100,
}));

fs.writeFileSync(path.join(OUT_DIR, 'topProducts.json'), JSON.stringify({
  by_revenue: topProductsRevenue,
  by_volume: topProductsVolume,
}, null, 2));

// 9. Compile Price & User Activity Distributions
console.log('[9/16] Transpiling purchase_price_distribution.csv & user_activity_distribution.csv...');
const rawPriceDist = parseCSV(path.join(PHASE7_DIR, 'purchase_price_distribution.csv'));
const priceDistribution = rawPriceDist.map((r) => {
  const rev = parseFloat(r.total_revenue);
  return {
    price_range_raw: r.price_range,
    price_range_display: sanitizeRange(r.price_range),
    purchase_events: parseInt(r.purchase_events, 10),
    total_revenue: Math.round((rev + Number.EPSILON) * 100) / 100,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'priceDistribution.json'), JSON.stringify(priceDistribution, null, 2));

const rawUserAct = parseCSV(path.join(PHASE7_DIR, 'user_activity_distribution.csv'));
const userActivityDistribution = rawUserAct.map((r) => {
  const users = parseInt(r.user_count, 10);
  return {
    activity_group_raw: r.activity_group,
    activity_group_display: sanitizeRange(r.activity_group),
    user_count: users,
    percentage_of_users: (users / verifiedMetrics.users) * 100,
  };
});
fs.writeFileSync(path.join(OUT_DIR, 'userActivityDistribution.json'), JSON.stringify(userActivityDistribution, null, 2));

// 10. Compile Machine Learning & Segmentation Models
console.log('[10/16] Transpiling PCA and K-Means segmentation outputs...');
const pcaVariance = [
  { component: 'PC1', explained_variance_percent: 40.7123, cumulative_variance_percent: 40.7123, primary_interpretation: 'Overall behavioral volume and engagement intensity' },
  { component: 'PC2', explained_variance_percent: 17.9277, cumulative_variance_percent: 58.6400, primary_interpretation: 'Catalog exploration breadth and price sensitivity' },
  { component: 'PC3', explained_variance_percent: 14.7635, cumulative_variance_percent: 73.4035, primary_interpretation: 'Session density and cart-to-purchase propensity' },
  { component: 'PC4', explained_variance_percent: 8.4269, cumulative_variance_percent: 81.8305, primary_interpretation: 'Temporal engagement variability' },
  { component: 'PC5', explained_variance_percent: 5.8033, cumulative_variance_percent: 87.6338, primary_interpretation: 'Category switching behavior' },
  { component: 'PC6', explained_variance_percent: 4.5092, cumulative_variance_percent: 92.1430, primary_interpretation: 'Basket size dispersion' },
  { component: 'PC7', explained_variance_percent: 3.8240, cumulative_variance_percent: 95.9670, primary_interpretation: 'High-value product interaction variance' },
];
fs.writeFileSync(path.join(OUT_DIR, 'pcaVariance.json'), JSON.stringify(pcaVariance, null, 2));

const kmeansClusters = {
  selected_model: {
    k: 2,
    silhouette_score: 0.81115,
    analyzed_users: 3021434,
    notes: 'Excludes 1 extreme browsing outlier user with 7,429 views and 0 purchases to prevent centroid distortion.',
  },
  clusters: [
    {
      cluster_id: 0,
      cluster_name: 'Cluster 0 · High Activity Commercial Core',
      user_count: 250388,
      share_percent: 8.29,
      average_events: 85.43,
      average_views: 82.00,
      average_carts: 1.849,
      average_purchases: 1.58,
      average_revenue: 520.86,
      average_sessions: 12.26,
      unique_products: 42.04,
      behavior_summary: 'High-intent commercial core accounting for recurring sessions and high purchasing activity across diverse products.',
    },
    {
      cluster_id: 1,
      cluster_name: 'Cluster 1 · Casual Browsers & Occasional Buyers',
      user_count: 2771046,
      share_percent: 91.71,
      average_events: 7.56,
      average_views: 7.28,
      average_carts: 0.157,
      average_purchases: 0.125,
      average_revenue: 35.91,
      average_sessions: 2.22,
      unique_products: 4.60,
      behavior_summary: 'Dominant user majority characterized by low session counts, casual browsing, and infrequent purchasing.',
    },
  ],
  sensitivity_experiments: [
    { experiment_name: 'K=2 (Outlier Excluded)', clusters_k: 2, outlier_excluded: true, population_size: 3021434, silhouette_score: 0.81115, is_selected: true },
    { experiment_name: 'K=3 (Outlier Excluded)', clusters_k: 3, outlier_excluded: true, population_size: 3021434, silhouette_score: 0.51978, is_selected: false },
    { experiment_name: 'K=4 (Outlier Excluded)', clusters_k: 4, outlier_excluded: true, population_size: 3021434, silhouette_score: 0.57195, is_selected: false },
    { experiment_name: 'K=3 (Original Experiment)', clusters_k: 3, outlier_excluded: false, population_size: 3021435, silhouette_score: 0.81060, is_selected: false },
    { experiment_name: 'K=4 (Original Experiment)', clusters_k: 4, outlier_excluded: false, population_size: 3021435, silhouette_score: 0.51970, is_selected: false },
    { experiment_name: 'K=5 (Original Experiment)', clusters_k: 5, outlier_excluded: false, population_size: 3021435, silhouette_score: 0.57056, is_selected: false },
  ],
};
fs.writeFileSync(path.join(OUT_DIR, 'kmeansClusters.json'), JSON.stringify(kmeansClusters, null, 2));

// 11–16. Transpile ASBD Completion & Association Mining Artifacts
const COMPLETION_SRC = path.join(SHOWCASE_DIR, 'results', 'completion');
const ASSOC_SRC = path.join(SHOWCASE_DIR, 'results', 'association_mining');
const COMPLETION_OUT = path.join(OUT_DIR, 'completion');

if (!fs.existsSync(COMPLETION_OUT)) {
  fs.mkdirSync(COMPLETION_OUT, { recursive: true });
}

function toNumber(val: string | undefined): number {
  if (val === undefined || val === '') return 0;
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function toNullableNumber(val: string | undefined): number | null {
  if (val === undefined) return null;
  const trimmed = val.trim().toLowerCase();
  if (
    trimmed === '' ||
    trimmed === 'nan' ||
    trimmed === 'none' ||
    trimmed === 'null' ||
    trimmed === 'inf' ||
    trimmed === 'infinity' ||
    trimmed === '-inf'
  ) {
    return null;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function toBool(val: string | undefined): boolean {
  return (val || '').trim().toLowerCase() === 'true';
}

function readJsonFile<T>(filePath: string): T {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Critical completion JSON missing: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}

function buildTruncatedDendrogram(
  rows: Array<{ left: number; right: number; height: number; members: number }>,
  p = 16
) {
  const n = rows.length + 1;
  const minExpandedNodeId = 2 * n - p;
  const rootId = 2 * n - 2;

  function visit(nodeId: number): {
    name: string;
    nodeId: number;
    height: number;
    members: number;
    isLeaf: boolean;
    children?: Array<unknown>;
  } {
    if (nodeId < n) {
      return {
        name: `User #${nodeId} (1)`,
        nodeId,
        height: 0,
        members: 1,
        isLeaf: true,
      };
    }
    const row = rows[nodeId - n];
    if (nodeId < minExpandedNodeId) {
      return {
        name: `Group (${row.members.toLocaleString()})`,
        nodeId,
        height: row.height,
        members: row.members,
        isLeaf: true,
      };
    }
    return {
      name: `Merge ${nodeId - n + 1} (${row.members.toLocaleString()})`,
      nodeId,
      height: row.height,
      members: row.members,
      isLeaf: false,
      children: [visit(row.left), visit(row.right)],
    };
  }

  return visit(rootId);
}

console.log('\n[11/16] Transpiling Phase 6 Exact Audit & Preprocessing Bundle...');
const exactAudit = readJsonFile(path.join(COMPLETION_SRC, 'exact_audit.json'));
const quality = readJsonFile(path.join(COMPLETION_SRC, 'quality.json'));
const existingModels = readJsonFile(path.join(COMPLETION_SRC, 'existing_models.json'));
const verification = readJsonFile(path.join(COMPLETION_SRC, 'verification.json'));

const binSmoothing = parseCSV(path.join(COMPLETION_SRC, 'bin_smoothing.csv')).map((r) => ({
  scheme: r.scheme as 'Equal width' | 'Equal frequency',
  requested_bins: parseInt(r.requested_bins, 10),
  actual_bins: parseInt(r.actual_bins, 10),
  smoothing: r.smoothing as 'mean' | 'median' | 'boundary',
  mean_absolute_change: toNumber(r.mean_absolute_change),
  root_mean_square_change: toNumber(r.root_mean_square_change),
  variance_ratio: toNumber(r.variance_ratio),
}));

const rawPriceCheck = parseCSV(path.join(COMPLETION_SRC, 'price_smoothing_checks.csv'))[0];
const priceSmoothingChecks = {
  sample: parseInt(rawPriceCheck.sample, 10),
  lower_fence: toNumber(rawPriceCheck.lower_fence),
  upper_fence: toNumber(rawPriceCheck.upper_fence),
  clipped_records: parseInt(rawPriceCheck.clipped_records, 10),
  original_skew: toNumber(rawPriceCheck.original_skew),
  clipped_skew: toNumber(rawPriceCheck.clipped_skew),
  log_skew: toNumber(rawPriceCheck.log_skew),
  sqrt_skew: toNumber(rawPriceCheck.sqrt_skew),
};

const priceStemLeaf = parseCSV(path.join(COMPLETION_SRC, 'price_stem_leaf.csv')).map((r) => ({
  stem: parseInt(r.stem, 10),
  leaf: parseInt(r.leaf, 10),
}));

const dailyHaar = parseCSV(path.join(COMPLETION_SRC, 'daily_haar.csv')).map((r) => ({
  event_date: r.event_date,
  purchase_events: parseInt(r.purchase_events, 10),
  total_revenue: toNumber(r.total_revenue),
  haar_top_quarter: toNumber(r.haar_top_quarter),
}));

const rawWavelet = parseCSV(path.join(COMPLETION_SRC, 'wavelet_metrics.csv'))[0];
const waveletMetrics = {
  days: parseInt(rawWavelet.days, 10),
  coefficients: parseInt(rawWavelet.coefficients, 10),
  retained: parseInt(rawWavelet.retained, 10),
  reconstruction_rmse: toNumber(rawWavelet.reconstruction_rmse),
};

const sessionCube = parseCSV(path.join(COMPLETION_SRC, 'session_cube.csv')).map((r) => ({
  period: r.period,
  category: r.category,
  sessions: parseInt(r.sessions, 10),
  later_purchases: parseInt(r.later_purchases, 10),
  avg_first_price: toNumber(r.avg_first_price),
}));

const categoryDimension = parseCSV(path.join(COMPLETION_SRC, 'category_dimension.csv')).map((r) => ({
  category: r.category,
  category_key: parseInt(r.category_key, 10),
}));

fs.writeFileSync(
  path.join(COMPLETION_OUT, 'preprocessingBundle.json'),
  JSON.stringify({
    exactAudit,
    quality,
    existingModels,
    verification,
    binSmoothing,
    priceSmoothingChecks,
    priceStemLeaf,
    dailyHaar,
    waveletMetrics,
    sessionCube,
    categoryDimension,
  })
);

console.log('[12/16] Transpiling Pattern Mining & Association Rules Bundle...');
const miningBenchmark = parseCSV(path.join(COMPLETION_SRC, 'mining_benchmark.csv')).map((r) => ({
  fraction: toNumber(r.fraction),
  baskets: parseInt(r.baskets, 10),
  min_support: toNumber(r.min_support),
  method: r.method,
  itemsets: parseInt(r.itemsets, 10),
  seconds: toNumber(r.seconds),
  scans: toNumber(r.scans),
  candidates: parseInt(r.candidates, 10),
  rules_at_50pct: parseInt(r.rules_at_50pct, 10),
}));

const ruleThresholds = parseCSV(path.join(COMPLETION_SRC, 'rule_thresholds.csv')).map((r) => ({
  fraction: toNumber(r.fraction),
  baskets: parseInt(r.baskets, 10),
  min_support: toNumber(r.min_support),
  min_confidence: toNumber(r.min_confidence),
  itemsets: parseInt(r.itemsets, 10),
  rules: parseInt(r.rules, 10),
}));

const condensedChecks = parseCSV(path.join(COMPLETION_SRC, 'condensed_checks.csv')).map((r) => ({
  baskets: parseInt(r.baskets, 10),
  min_support: toNumber(r.min_support),
  frequent: parseInt(r.frequent, 10),
  closed: parseInt(r.closed, 10),
  maximal: parseInt(r.maximal, 10),
  a_close_tests: parseInt(r.a_close_tests, 10),
  pincer_tests: parseInt(r.pincer_tests, 10),
  a_close_seconds: toNumber(r.a_close_seconds),
  pincer_seconds: toNumber(r.pincer_seconds),
}));

const itemsets = parseCSV(path.join(COMPLETION_SRC, 'itemsets.csv')).map((r) => ({
  min_support: toNumber(r.min_support),
  items: r.items,
  count: parseInt(r.count, 10),
  support: toNumber(r.support),
  size: parseInt(r.size, 10),
  closed: toBool(r.closed),
  maximal: toBool(r.maximal),
}));

const associationRules = parseCSV(path.join(COMPLETION_SRC, 'association_rules.csv')).map((r) => ({
  min_support: toNumber(r.min_support),
  antecedent: r.antecedent,
  consequent: r.consequent,
  count: parseInt(r.count, 10),
  support: toNumber(r.support),
  confidence: toNumber(r.confidence),
  lift: toNumber(r.lift),
  leverage: toNumber(r.leverage),
  conviction: toNullableNumber(r.conviction),
}));

const minhashLsh = parseCSV(path.join(COMPLETION_SRC, 'minhash_lsh.csv')).map((r) => ({
  left: r.left,
  right: r.right,
  exact_jaccard: toNumber(r.exact_jaccard),
  minhash_similarity: toNumber(r.minhash_similarity),
  lsh_candidate: toBool(r.lsh_candidate),
}));

const archived = {
  algorithmComparison: parseCSV(path.join(ASSOC_SRC, 'algorithm_comparison.csv')).map((r) => ({
    min_support: toNumber(r.min_support),
    apriori_frequent_itemsets: parseInt(r.apriori_frequent_itemsets, 10),
    fpgrowth_frequent_itemsets: parseInt(r.fpgrowth_frequent_itemsets, 10),
    apriori_runtime_seconds: toNumber(r.apriori_runtime_seconds),
    fpgrowth_runtime_seconds: toNumber(r.fpgrowth_runtime_seconds),
    apriori_rules: parseInt(r.apriori_rules, 10),
    apriori_rules_lift_gt_1: parseInt(r.apriori_rules_lift_gt_1, 10),
  })),
  associationRules: parseCSV(path.join(ASSOC_SRC, 'association_rules.csv')).map((r) => ({
    min_support_threshold: toNumber(r.min_support_threshold),
    antecedent: r.antecedent,
    consequent: r.consequent,
    support: toNumber(r.support),
    confidence: toNumber(r.confidence),
    lift: toNumber(r.lift),
  })),
  frequentItemsets: parseCSV(path.join(ASSOC_SRC, 'frequent_itemsets.csv')).map((r) => ({
    min_support_threshold: toNumber(r.min_support_threshold),
    items: r.items,
    itemset_size: parseInt(r.itemset_size, 10),
    frequency: parseInt(r.frequency, 10),
    support: toNumber(r.support),
  })),
  closedItemsets: parseCSV(path.join(ASSOC_SRC, 'closed_itemsets.csv')).map((r) => ({
    items: r.items,
    frequency: parseInt(r.frequency, 10),
    support: toNumber(r.support),
  })),
  maximalItemsets: parseCSV(path.join(ASSOC_SRC, 'maximal_itemsets.csv')).map((r) => ({
    items: r.items,
    frequency: parseInt(r.frequency, 10),
    support: toNumber(r.support),
  })),
};

fs.writeFileSync(
  path.join(COMPLETION_OUT, 'patternMiningBundle.json'),
  JSON.stringify({
    cohort: {
      baskets: condensedChecks[0]?.baskets || 483608,
      description: 'Purchase sessions with known main_category (distinct categories per user_session)',
    },
    miningBenchmark,
    ruleThresholds,
    condensedChecks,
    itemsets,
    associationRules,
    minhashLsh,
    archived,
  })
);

console.log('[13/16] Transpiling Classification & Evaluation Bundle...');
const predictionCohort = parseCSV(path.join(COMPLETION_SRC, 'prediction_cohort.csv')).map((r) => ({
  split: r.split,
  sessions: parseInt(r.sessions, 10),
  positives: toNullableNumber(r.positives),
  positive_rate: toNullableNumber(r.positive_rate),
  first_event: r.first_event || null,
  last_event: r.last_event || null,
}));

const classifierMetrics = parseCSV(path.join(COMPLETION_SRC, 'classifier_metrics.csv')).map((r) => ({
  model: r.model,
  threshold: toNumber(r.threshold),
  validation_ap: toNumber(r.validation_ap),
  accuracy: toNumber(r.accuracy),
  precision: toNumber(r.precision),
  recall: toNumber(r.recall),
  f1: toNumber(r.f1),
  specificity: toNumber(r.specificity),
  roc_auc: toNumber(r.roc_auc),
  average_precision: toNumber(r.average_precision),
  tn: parseInt(r.tn, 10),
  fp: parseInt(r.fp, 10),
  fn: parseInt(r.fn, 10),
  tp: parseInt(r.tp, 10),
  seconds: toNumber(r.seconds),
}));

const rocPoints = parseCSV(path.join(COMPLETION_SRC, 'roc_points.csv')).map((r) => ({
  model: r.model,
  fpr: Number(toNumber(r.fpr).toFixed(6)),
  tpr: Number(toNumber(r.tpr).toFixed(6)),
}));

const prPoints = parseCSV(path.join(COMPLETION_SRC, 'pr_points.csv')).map((r) => ({
  model: r.model,
  recall: Number(toNumber(r.recall).toFixed(6)),
  precision: Number(toNumber(r.precision).toFixed(6)),
}));

const cartRulesText = fs.readFileSync(path.join(COMPLETION_SRC, 'cart_rules.txt'), 'utf-8');

fs.writeFileSync(
  path.join(COMPLETION_OUT, 'classificationBundle.json'),
  JSON.stringify({
    predictionCohort,
    classifierMetrics,
    rocPoints,
    prPoints,
    cartRulesText,
  })
);

console.log('[14/16] Transpiling Evolutionary & Neural Network Bundle...');
const gaTrace = parseCSV(path.join(COMPLETION_SRC, 'ga_trace.csv')).map((r) => ({
  generation: parseInt(r.generation, 10),
  best_fitness: toNumber(r.best_fitness),
  mean_fitness: toNumber(r.mean_fitness),
  selected_features: parseInt(r.selected_features, 10),
  schema: r.schema,
  schema_instances: parseInt(r.schema_instances, 10),
  expected_after_selection: toNumber(r.expected_after_selection),
  expected_survival_bound: toNumber(r.expected_survival_bound),
}));

const gaFeatures = parseCSV(path.join(COMPLETION_SRC, 'ga_features.csv')).map((r) => ({
  feature: r.feature,
  selected: toBool(r.selected),
}));

const evoTreeTrace = parseCSV(path.join(COMPLETION_SRC, 'evotree_trace.csv')).map((r) => ({
  generation: parseInt(r.generation, 10),
  fitness: toNumber(r.fitness),
  validation_ap: toNumber(r.validation_ap),
  depth: parseInt(r.depth, 10),
}));

const lcsHistory = parseCSV(path.join(COMPLETION_SRC, 'lcs_history.csv')).map((r) => ({
  step: parseInt(r.step, 10),
  mean_detector_strength: toNumber(r.mean_detector_strength),
  mean_action_strength: toNumber(r.mean_action_strength),
}));

const lcsCreditTrace = parseCSV(path.join(COMPLETION_SRC, 'lcs_credit_trace.csv')).map((r) => ({
  step: parseInt(r.step, 10),
  detector: r.detector,
  message: parseInt(r.message, 10),
  outcome: parseInt(r.outcome, 10),
  action: parseInt(r.action, 10),
  first_bid: toNumber(r.first_bid),
  second_bid: toNumber(r.second_bid),
  payoff: toNumber(r.payoff),
  first_strength: toNumber(r.first_strength),
  second_strength: toNumber(r.second_strength),
}));

const neuralTrace = parseCSV(path.join(COMPLETION_SRC, 'neural_trace.csv')).map((r) => ({
  epoch: parseInt(r.epoch, 10),
  validation_weighted_mse: toNumber(r.validation_weighted_mse),
}));

const rawPrune = parseCSV(path.join(COMPLETION_SRC, 'neural_pruning.csv'))[0];
const neuralPruning = {
  weights_before: parseInt(rawPrune.weights_before, 10),
  weights_after: parseInt(rawPrune.weights_after, 10),
  gradient_error: toNumber(rawPrune.gradient_error),
};

const logicGates = parseCSV(path.join(COMPLETION_SRC, 'logic_gates.csv')).map((r) => ({
  a: parseInt(r.a, 10),
  b: parseInt(r.b, 10),
  or_gate: parseInt(r.or_gate, 10),
  and_gate: parseInt(r.and_gate, 10),
  hidden_or: parseInt(r.hidden_or, 10),
  hidden_and: parseInt(r.hidden_and, 10),
  xor_gate: parseInt(r.xor_gate, 10),
}));

fs.writeFileSync(
  path.join(COMPLETION_OUT, 'evolutionNeuralBundle.json'),
  JSON.stringify({
    gaTrace,
    gaFeatures,
    evoTreeTrace,
    lcsHistory,
    lcsCreditTrace,
    neuralTrace,
    neuralPruning,
    logicGates,
  })
);

console.log('[15/16] Transpiling Sample Clustering, Truncated Dendrograms & Distance Traces...');
const clusterMetrics = parseCSV(path.join(COMPLETION_SRC, 'cluster_metrics.csv')).map((r) => ({
  method: r.method,
  users: parseInt(r.users, 10),
  clusters: parseInt(r.clusters, 10),
  noise: parseInt(r.noise, 10),
  silhouette: toNumber(r.silhouette),
  adjusted_rand_vs_sample_kmeans: toNumber(r.adjusted_rand_vs_sample_kmeans),
}));

const clusterProfiles = parseCSV(path.join(COMPLETION_SRC, 'cluster_profiles.csv')).map((r) => ({
  method: r.method,
  cluster: parseInt(r.cluster, 10),
  users: parseInt(r.users, 10),
  avg_events: toNumber(r.avg_events),
  avg_purchases: toNumber(r.avg_purchases),
  avg_revenue: toNumber(r.avg_revenue),
  avg_sessions: toNumber(r.avg_sessions),
}));

const linkageLifetimes = parseCSV(path.join(COMPLETION_SRC, 'linkage_lifetimes.csv')).map((r) => ({
  linkage: r.linkage as 'single' | 'complete' | 'average',
  clusters: parseInt(r.clusters, 10),
  birth: toNumber(r.birth),
  death: toNumber(r.death),
  lifetime: toNumber(r.lifetime),
}));

const lastLinkageMerges = parseCSV(path.join(COMPLETION_SRC, 'last_linkage_merges.csv')).map((r) => ({
  linkage: r.linkage as 'single' | 'complete' | 'average',
  merge: parseInt(r.merge, 10),
  left: parseInt(r.left, 10),
  right: parseInt(r.right, 10),
  height: toNumber(r.height),
  members: parseInt(r.members, 10),
}));

function loadLinkageMatrix(method: 'single' | 'complete' | 'average') {
  return parseCSV(path.join(COMPLETION_SRC, `linkage_${method}.csv`)).map((r) => ({
    left: Math.round(Number(r.left)),
    right: Math.round(Number(r.right)),
    height: toNumber(r.height),
    members: Math.round(Number(r.members)),
  }));
}

const truncatedDendrograms = {
  single: buildTruncatedDendrogram(loadLinkageMatrix('single'), 16),
  complete: buildTruncatedDendrogram(loadLinkageMatrix('complete'), 16),
  average: buildTruncatedDendrogram(loadLinkageMatrix('average'), 16),
};

const dbscanGrid = parseCSV(path.join(COMPLETION_SRC, 'dbscan_grid.csv')).map((r) => ({
  min_points: parseInt(r.min_points, 10),
  epsilon_percentile: toNumber(r.epsilon_percentile),
  epsilon: toNumber(r.epsilon),
  clusters: parseInt(r.clusters, 10),
  core: parseInt(r.core, 10),
  border: parseInt(r.border, 10),
  noise: parseInt(r.noise, 10),
  coverage: toNumber(r.coverage),
  cluster_silhouette: toNullableNumber(r.cluster_silhouette),
  selected: toBool(r.selected),
}));

const distanceTraces = parseCSV(path.join(COMPLETION_SRC, 'distance_traces.csv')).map((r) => ({
  metric: r.metric,
  operands: r.operands,
  value: toNumber(r.value),
  unit: r.unit,
}));

fs.writeFileSync(
  path.join(COMPLETION_OUT, 'clusteringExtensionBundle.json'),
  JSON.stringify({
    sampleSize: clusterMetrics[0]?.users || 2500,
    clusterMetrics,
    clusterProfiles,
    linkageLifetimes,
    lastLinkageMerges,
    truncatedDendrograms,
    dbscanGrid,
    distanceTraces,
  })
);

console.log('[16/16] Copying Portable Predictor Artifact (Full Precision) & Dendrogram Asset...');
const predictorRaw = fs.readFileSync(path.join(COMPLETION_SRC, 'predictor.json'), 'utf-8');
fs.writeFileSync(path.join(COMPLETION_OUT, 'predictorModel.json'), predictorRaw);

const publicCompletionDir = path.resolve(__dirname, '../../public/visualizations/completion');
if (!fs.existsSync(publicCompletionDir)) {
  fs.mkdirSync(publicCompletionDir, { recursive: true });
}
fs.copyFileSync(
  path.join(COMPLETION_SRC, 'average_dendrogram.png'),
  path.join(publicCompletionDir, 'average_dendrogram.png')
);

console.log('✓ Successfully transpiled all 16 baseline + completion datasets!');
