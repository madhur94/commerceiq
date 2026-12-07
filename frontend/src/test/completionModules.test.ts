import { describe, it, expect } from 'vitest';
import { preprocessingBundle } from '@/data/completion/preprocessing';
import { patternMiningBundle } from '@/data/completion/patternMining';
import { classificationBundle } from '@/data/completion/classification';
import { evolutionNeuralBundle } from '@/data/completion/evolutionNeural';
import { clusteringExtensionBundle } from '@/data/completion/clusteringExtension';

describe('Batches 3–6: ASBD Completion Analytical Integrity', () => {
  it('verifies Batch 3 full-corpus exact audit, Haar reconstruction, and session cube', () => {
    expect(preprocessingBundle.exactAudit.duplicate_groups).toBe(0);
    expect(preprocessingBundle.exactAudit.extra_rows).toBe(0);
    expect(preprocessingBundle.exactAudit.columns).toHaveLength(16);
    expect(preprocessingBundle.quality.rows).toBe(42349874);
    expect(preprocessingBundle.quality.nonpositive_prices).toBe(0);

    expect(preprocessingBundle.dailyHaar).toHaveLength(32);
    expect(preprocessingBundle.waveletMetrics.retained).toBe(8);
    expect(preprocessingBundle.waveletMetrics.coefficients).toBe(32);

    const cubeSum = preprocessingBundle.sessionCube.reduce((a, r) => a + r.sessions, 0);
    expect(cubeSum).toBe(92586);
    expect(preprocessingBundle.categoryDimension).toHaveLength(14);
  });

  it('verifies Batch 4 pattern mining agreement across 7 algorithms and cohort isolation', () => {
    expect(patternMiningBundle.cohort.baskets).toBe(483608);
    expect(patternMiningBundle.miningBenchmark).toHaveLength(210);
    expect(patternMiningBundle.minhashLsh).toHaveLength(190);

    // Every (fraction, min_support) scenario must agree across all 7 miners
    const groups = new Map<string, Set<number>>();
    for (const row of patternMiningBundle.miningBenchmark) {
      const key = `${row.fraction}-${row.min_support}`;
      if (!groups.has(key)) groups.set(key, new Set());
      groups.get(key)!.add(row.itemsets);
    }
    expect(groups.size).toBe(30);
    for (const set of groups.values()) {
      expect(set.size).toBe(1);
    }

    // Archived cohort kept isolated
    expect(patternMiningBundle.archived.algorithmComparison).toHaveLength(3);
    expect(patternMiningBundle.archived.associationRules).toHaveLength(22);
  });

  it('verifies Batch 5 classification leaderboard, confusion matrices, GA & MLFF traces', () => {
    expect(classificationBundle.classifierMetrics).toHaveLength(12);
    for (const m of classificationBundle.classifierMetrics) {
      expect(m.tn + m.fp + m.fn + m.tp).toBe(16927);
      expect(m.fn + m.tp).toBe(1130);
    }
    const baseline = classificationBundle.classifierMetrics.find((m) => m.model === 'Constant prevalence');
    expect(baseline?.average_precision).toBeCloseTo(1130 / 16927, 6);

    expect(evolutionNeuralBundle.gaTrace).toHaveLength(12);
    expect(evolutionNeuralBundle.gaFeatures).toHaveLength(23);
    expect(evolutionNeuralBundle.gaFeatures.filter((f) => f.selected)).toHaveLength(14);
    expect(evolutionNeuralBundle.neuralPruning.weights_before).toBe(384);
    expect(evolutionNeuralBundle.neuralPruning.weights_after).toBe(307);
    expect(evolutionNeuralBundle.neuralPruning.gradient_error).toBeLessThan(1e-9);
    expect(evolutionNeuralBundle.logicGates).toHaveLength(4);
    for (const row of evolutionNeuralBundle.logicGates) {
      expect(row.xor_gate).toBe(row.a ^ row.b);
      expect(row.or_gate).toBe(row.a | row.b);
      expect(row.and_gate).toBe(row.a & row.b);
    }
  });

  it('verifies Batch 6 sample clustering (2,500 users), truncated dendrograms & DBSCAN invariants', () => {
    expect(clusteringExtensionBundle.sampleSize).toBe(2500);
    expect(clusteringExtensionBundle.clusterMetrics).toHaveLength(6);

    for (const gridRow of clusteringExtensionBundle.dbscanGrid) {
      expect(gridRow.core + gridRow.border + gridRow.noise).toBe(2500);
    }
    expect(clusteringExtensionBundle.dbscanGrid.filter((r) => r.selected)).toHaveLength(1);

    // Verify all 3 truncated dendrograms have 16 leaf clusters summing to 2,500 members
    for (const key of ['single', 'complete', 'average'] as const) {
      const root = clusteringExtensionBundle.truncatedDendrograms[key];
      expect(root.members).toBe(2500);
      const leaves: number[] = [];
      const walk = (node: typeof root) => {
        if (node.isLeaf) leaves.push(node.members);
        else node.children?.forEach(walk);
      };
      walk(root);
      expect(leaves).toHaveLength(16);
      expect(leaves.reduce((a, b) => a + b, 0)).toBe(2500);
    }

    expect(clusteringExtensionBundle.distanceTraces).toHaveLength(8);
  });
});
