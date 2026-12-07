/**
 * CommerceIQ Data Contracts — Frequent Pattern Mining, Association Rules & MinHash/LSH
 * Grounded in results/completion/ and archived results/association_mining/.
 */

export interface MiningBenchmarkRow {
  fraction: number;
  baskets: number;
  min_support: number;
  method: string;
  itemsets: number;
  seconds: number;
  scans: number;
  candidates: number;
  rules_at_50pct: number;
}

export interface RuleThresholdRow {
  fraction: number;
  baskets: number;
  min_support: number;
  min_confidence: number;
  itemsets: number;
  rules: number;
}

export interface CondensedCheckRow {
  baskets: number;
  min_support: number;
  frequent: number;
  closed: number;
  maximal: number;
  a_close_tests: number;
  pincer_tests: number;
  a_close_seconds: number;
  pincer_seconds: number;
}

export interface ItemsetRecord {
  min_support: number;
  items: string;
  count: number;
  support: number;
  size: number;
  closed: boolean;
  maximal: boolean;
}

export interface CompletionAssociationRule {
  min_support: number;
  antecedent: string;
  consequent: string;
  count: number;
  support: number;
  confidence: number;
  lift: number;
  leverage: number;
  conviction: number | null; // null represents infinite conviction when confidence === 1
}

export interface MinHashLshRow {
  left: string;
  right: string;
  exact_jaccard: number;
  minhash_similarity: number;
  lsh_candidate: boolean;
}

export interface ArchivedAlgorithmComparisonRow {
  min_support: number;
  apriori_frequent_itemsets: number;
  fpgrowth_frequent_itemsets: number;
  apriori_runtime_seconds: number;
  fpgrowth_runtime_seconds: number;
  apriori_rules: number;
  apriori_rules_lift_gt_1: number;
}

export interface ArchivedAssociationRule {
  min_support_threshold: number;
  antecedent: string;
  consequent: string;
  support: number;
  confidence: number;
  lift: number;
}

export interface ArchivedFrequentItemset {
  min_support_threshold: number;
  items: string;
  itemset_size: number;
  frequency: number;
  support: number;
}

export interface ArchivedCondensedItemset {
  items: string;
  frequency: number;
  support: number;
}

export interface PatternMiningBundle {
  cohort: {
    baskets: number;
    description: string;
  };
  miningBenchmark: MiningBenchmarkRow[];
  ruleThresholds: RuleThresholdRow[];
  condensedChecks: CondensedCheckRow[];
  itemsets: ItemsetRecord[];
  associationRules: CompletionAssociationRule[];
  minhashLsh: MinHashLshRow[];
  archived: {
    algorithmComparison: ArchivedAlgorithmComparisonRow[];
    associationRules: ArchivedAssociationRule[];
    frequentItemsets: ArchivedFrequentItemset[];
    closedItemsets: ArchivedCondensedItemset[];
    maximalItemsets: ArchivedCondensedItemset[];
  };
}
