import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { KpiCard } from '@/components/common/KpiCard';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { StatusIndicator } from '@/components/common/StatusIndicator';
import { useECharts } from '@/charts/useECharts';
import { patternMiningBundle } from '@/data/completion/patternMining';
import { formatInteger } from '@/utils/formatters';
import { buildSafeCsv, downloadCsv } from '@/utils/csvExport';
import {
  Network,
  Cpu,
  Layers,
  Filter,
  Download,
  Archive,
  Sparkles,
  Search,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type CohortMode = 'completion' | 'archived';
type BenchmarkMetric = 'seconds' | 'candidates' | 'scans';
type ItemsetFilter = 'Frequent' | 'Closed' | 'Maximal';
type ArchivedItemsetFilter = 'frequent' | 'closed' | 'maximal';

export const PatternMiningView: React.FC = () => {
  const [cohortMode, setCohortMode] = useState<CohortMode>('completion');

  // Completion cohort controls
  const [fraction, setFraction] = useState<number>(1.0);
  const [minSupport, setMinSupport] = useState<number>(0.0001);
  const [benchMetric, setBenchMetric] = useState<BenchmarkMetric>('seconds');
  const [itemsetFilter, setItemsetFilter] = useState<ItemsetFilter>('Frequent');
  const [ruleMinConf, setRuleMinConf] = useState<number>(0.01);
  const [ruleMinLift, setRuleMinLift] = useState<number>(0);
  const [lshFilter, setLshFilter] = useState<'all' | 'candidates' | 'non_candidates'>('all');

  // Archived cohort controls
  const [archivedSupport, setArchivedSupport] = useState<number>(0.001);
  const [archivedItemsetTab, setArchivedItemsetTab] = useState<ArchivedItemsetFilter>('frequent');
  const [archivedSearch, setArchivedSearch] = useState<string>('');

  const supportOptions = useMemo(
    () => Array.from(new Set(patternMiningBundle.miningBenchmark.map((r) => r.min_support))).sort((a, b) => a - b),
    []
  );
  const condensedSupports = useMemo(
    () => patternMiningBundle.condensedChecks.map((c) => c.min_support),
    []
  );

  // Selected benchmark rows at chosen support across fractions OR at chosen fraction across supports
  const runtimeByFractionOptions = useMemo<echarts.EChartsOption>(() => {
    const methods = Array.from(new Set(patternMiningBundle.miningBenchmark.map((r) => r.method)));
    const fractions = [0.2, 0.5, 1.0];
    const palette = ['#8B5CF6', '#06B6D4', '#DBB474', '#10B981', '#EC4899', '#6366F1', '#F59E0B'];

    const metricLabel: Record<BenchmarkMetric, string> = {
      seconds: 'Runtime (seconds)',
      candidates: 'Candidates Evaluated',
      scans: 'Dataset Scans',
    };

    return {
      tooltip: { trigger: 'axis' },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 10 }, type: 'scroll' },
      grid: { top: 40, right: 20, bottom: 30, left: 65, containLabel: false },
      xAxis: {
        type: 'category',
        data: fractions.map((f) => {
          const row = patternMiningBundle.miningBenchmark.find((r) => r.fraction === f);
          return `${Math.round(f * 100)}% (${formatInteger(row?.baskets)})`;
        }),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        name: metricLabel[benchMetric],
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: methods.map((method, idx) => ({
        name: method,
        type: 'line',
        smooth: 0.2,
        symbolSize: 7,
        lineStyle: { width: 2, color: palette[idx % palette.length] },
        itemStyle: { color: palette[idx % palette.length] },
        data: fractions.map((f) => {
          const row = patternMiningBundle.miningBenchmark.find(
            (r) => r.fraction === f && r.min_support === minSupport && r.method === method
          );
          if (!row) return 0;
          return benchMetric === 'seconds' ? Number(row.seconds.toFixed(6)) : row[benchMetric];
        }),
      })),
    };
  }, [minSupport, benchMetric]);

  const currentBenchmarkTable = useMemo(
    () =>
      patternMiningBundle.miningBenchmark.filter(
        (r) => r.fraction === fraction && r.min_support === minSupport
      ),
    [fraction, minSupport]
  );

  // Support x Confidence Heatmap
  const heatmapOptions = useMemo<echarts.EChartsOption>(() => {
    const rows = patternMiningBundle.ruleThresholds.filter((r) => r.fraction === fraction);
    const supports = Array.from(new Set(rows.map((r) => r.min_support))).sort((a, b) => a - b);
    const confs = Array.from(new Set(rows.map((r) => r.min_confidence))).sort((a, b) => a - b);

    const data = rows.map((r) => [
      supports.indexOf(r.min_support),
      confs.indexOf(r.min_confidence),
      r.rules,
    ]);
    const maxRules = Math.max(1, ...rows.map((r) => r.rules));

    return {
      tooltip: {
        position: 'top',
        formatter: (params: unknown) => {
          const p = params as { value: [number, number, number] };
          return `<div class="text-xs font-mono">Support ≥ ${(supports[p.value[0]] * 100).toFixed(2)}%<br/>Confidence ≥ ${(confs[p.value[1]] * 100).toFixed(1)}%<br/>Exported Rules: <strong>${p.value[2]}</strong></div>`;
        },
      },
      grid: { top: 20, right: 65, bottom: 45, left: 65 },
      xAxis: {
        type: 'category',
        data: supports.map((s) => `${(s * 100).toFixed(2)}%`),
        axisLabel: { color: '#94A3B8', fontSize: 10, rotate: 30 },
      },
      yAxis: {
        type: 'category',
        data: confs.map((c) => `${(c * 100).toFixed(1)}%`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      visualMap: {
        min: 0,
        max: maxRules,
        calculable: false,
        orient: 'vertical',
        right: 5,
        top: 'center',
        textStyle: { color: '#94A3B8', fontSize: 10 },
        inRange: {
          color: ['#122621', '#325347', '#A9854C', '#DBB474'],
        },
      },
      series: [
        {
          name: 'Rules',
          type: 'heatmap',
          data,
          label: {
            show: true,
            color: '#F2EEE0',
            fontSize: 10,
          },
        },
      ],
    };
  }, [fraction]);

  // Filtered completion itemsets (if support > 0.005, explain condensed exports stop at 0.005)
  const effectiveCondensedSupport = useMemo(() => {
    if (condensedSupports.includes(minSupport)) return minSupport;
    return 0.005;
  }, [minSupport, condensedSupports]);

  const filteredItemsets = useMemo(() => {
    return patternMiningBundle.itemsets
      .filter((it) => it.min_support === effectiveCondensedSupport)
      .filter((it) => {
        if (itemsetFilter === 'Closed') return it.closed;
        if (itemsetFilter === 'Maximal') return it.maximal;
        return true;
      })
      .sort((a, b) => b.support - a.support);
  }, [effectiveCondensedSupport, itemsetFilter]);

  // Filtered completion association rules
  const filteredCompletionRules = useMemo(() => {
    return patternMiningBundle.associationRules
      .filter((r) => r.min_support === minSupport)
      .filter((r) => r.confidence >= ruleMinConf && r.lift >= ruleMinLift)
      .sort((a, b) => b.confidence - a.confidence);
  }, [minSupport, ruleMinConf, ruleMinLift]);

  // Category Association Network (ECharts Graph)
  const networkRules = cohortMode === 'completion'
    ? filteredCompletionRules
    : patternMiningBundle.archived.associationRules.filter((r) => r.min_support_threshold === archivedSupport);

  const networkOptions = useMemo<echarts.EChartsOption>(() => {
    const nodeCounts = new Map<string, number>();
    const edges: Array<{ source: string; target: string; value: number; lineStyle: { width: number } }> = [];

    for (const rule of networkRules) {
      const ant = rule.antecedent;
      const con = rule.consequent;
      nodeCounts.set(ant, (nodeCounts.get(ant) || 0) + 1);
      nodeCounts.set(con, (nodeCounts.get(con) || 0) + 1);
      edges.push({
        source: ant,
        target: con,
        value: Number((rule.confidence * 100).toFixed(2)),
        lineStyle: { width: Math.max(1.5, Math.min(6, rule.confidence * 10)) },
      });
    }

    const nodes = Array.from(nodeCounts.entries()).map(([name, degree]) => ({
      name,
      symbolSize: Math.min(46, 18 + degree * 5),
      itemStyle: {
        color: name === 'electronics' ? '#DBB474' : '#06B6D4',
        borderColor: '#F2EEE0',
        borderWidth: 1,
      },
      label: { show: true, color: '#F2EEE0', fontSize: 10 },
    }));

    return {
      tooltip: {
        formatter: (params: unknown) => {
          const p = params as { dataType: string; name?: string; data?: { source?: string; target?: string; value?: number } };
          if (p.dataType === 'edge' && p.data) {
            return `<div class="text-xs font-mono">${p.data.source} → ${p.data.target}<br/>Confidence: <strong>${p.data.value}%</strong></div>`;
          }
          return `<div class="text-xs font-mono">${p.name}</div>`;
        },
      },
      series: [
        {
          type: 'graph',
          layout: 'circular',
          circular: { rotateLabel: true },
          roam: true,
          edgeSymbol: ['none', 'arrow'],
          edgeSymbolSize: [4, 8],
          data: nodes,
          links: edges,
          lineStyle: {
            color: 'rgba(219, 180, 116, 0.55)',
            curveness: 0.2,
          },
        },
      ],
    };
  }, [networkRules]);

  // MinHash vs Exact Jaccard Scatter
  const filteredLsh = useMemo(() => {
    return patternMiningBundle.minhashLsh.filter((r) => {
      if (lshFilter === 'candidates') return r.lsh_candidate;
      if (lshFilter === 'non_candidates') return !r.lsh_candidate;
      return true;
    });
  }, [lshFilter]);

  const minhashOptions = useMemo<echarts.EChartsOption>(() => {
    const candidates = patternMiningBundle.minhashLsh
      .filter((r) => r.lsh_candidate)
      .map((r) => [r.exact_jaccard, r.minhash_similarity, `${r.left} ↔ ${r.right}`]);
    const nonCandidates = patternMiningBundle.minhashLsh
      .filter((r) => !r.lsh_candidate)
      .map((r) => [r.exact_jaccard, r.minhash_similarity, `${r.left} ↔ ${r.right}`]);

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { value: [number, number, string]; seriesName: string };
          return `<div class="text-xs font-mono"><strong>${p.value[2]}</strong><br/>Status: ${p.seriesName}<br/>Exact Jaccard: ${p.value[0].toFixed(3)}<br/>MinHash (96 perm): ${p.value[1].toFixed(3)}</div>`;
        },
      },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 36, right: 20, bottom: 38, left: 52 },
      xAxis: {
        type: 'value',
        name: 'Exact Jaccard',
        min: 0,
        max: 0.65,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        name: 'MinHash Estimate',
        min: 0,
        max: 0.65,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'LSH Candidate (24×4 band match)',
          type: 'scatter',
          symbolSize: 9,
          itemStyle: { color: '#10B981' },
          data: candidates,
        },
        {
          name: 'Non-Candidate',
          type: 'scatter',
          symbolSize: 7,
          itemStyle: { color: '#64748B', opacity: 0.7 },
          data: nonCandidates,
        },
        {
          name: 'y = x ideal',
          type: 'line',
          symbol: 'none',
          lineStyle: { color: '#DBB474', type: 'dashed', width: 1.5 },
          data: [
            [0, 0],
            [0.65, 0.65],
          ],
        },
      ],
    };
  }, []);

  const { containerRef: benchChartRef } = useECharts({ options: runtimeByFractionOptions });
  const { containerRef: heatmapChartRef } = useECharts({ options: heatmapOptions });
  const { containerRef: networkChartRef } = useECharts({ options: networkOptions });
  const { containerRef: minhashChartRef } = useECharts({ options: minhashOptions });

  const handleExportCompletionRules = () => {
    const headers = ['Min Support', 'Antecedent', 'Consequent', 'Count', 'Support', 'Confidence', 'Lift', 'Leverage', 'Conviction'];
    const rows = filteredCompletionRules.map((r) => [
      r.min_support,
      r.antecedent,
      r.consequent,
      r.count,
      r.support,
      r.confidence,
      r.lift,
      r.leverage,
      r.conviction === null ? 'Infinity' : r.conviction,
    ]);
    downloadCsv(`commerceiq_completion_rules_${minSupport}.csv`, buildSafeCsv(headers, rows));
  };

  const handleExportArchivedRules = () => {
    const rows = patternMiningBundle.archived.associationRules
      .filter((r) => r.min_support_threshold === archivedSupport)
      .map((r) => [r.min_support_threshold, r.antecedent, r.consequent, r.support, r.confidence, r.lift]);
    downloadCsv(
      `commerceiq_archived_rules_${archivedSupport}.csv`,
      buildSafeCsv(['Min Support', 'Antecedent', 'Consequent', 'Support', 'Confidence', 'Lift'], rows)
    );
  };

  // Archived itemsets filtered
  const archivedItems = useMemo(() => {
    const q = archivedSearch.trim().toLowerCase();
    if (archivedItemsetTab === 'frequent') {
      return patternMiningBundle.archived.frequentItemsets
        .filter((r) => r.min_support_threshold === archivedSupport)
        .filter((r) => !q || r.items.toLowerCase().includes(q));
    }
    const list =
      archivedItemsetTab === 'closed'
        ? patternMiningBundle.archived.closedItemsets
        : patternMiningBundle.archived.maximalItemsets;
    return list.filter((r) => !q || r.items.toLowerCase().includes(q));
  }, [archivedItemsetTab, archivedSupport, archivedSearch]);

  return (
    <PageTransition>
      <PageHeader
        title="Frequent Pattern Mining, Association Rules & LSH"
        category="Syllabus Modules 3 & 4 · Market Basket & Similarity"
        description="Exact agreement across 7 frequent pattern algorithms, Galois-closed A-Close and bidirectional Pincer-Search condensed sets, rule interest metrics, and 96-permutation MinHash/LSH similarity."
        badge={<StatusIndicator status="verified" label="30 Scenarios Verified" />}
      />

      {/* Macro KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <KpiCard
          label="Purchase Basket Cohort"
          value={formatInteger(patternMiningBundle.cohort.baskets)}
          unitLabel="sessions"
          icon={Layers}
          contextPill="Completion Cohort"
          contextVariant="brass"
          footnote="Purchase sessions with known main_category (singleton-inclusive)"
        />
        <KpiCard
          label="Exact Frequent Miners"
          value="7 Algorithms"
          icon={Cpu}
          contextPill="100% Parity"
          contextVariant="emerald"
          footnote="Apriori, FP-Growth, DIC, DHP, Reduction, Eclat, Partitioning"
        />
        <KpiCard
          label="Condensed Miners"
          value="A-Close & Pincer"
          icon={Network}
          contextPill="Closed & Maximal"
          contextVariant="brass"
          footnote="26 frequent, 26 closed, 17 maximal at 0.01% support"
        />
        <KpiCard
          label="MinHash / LSH Pairs"
          value="190 Pairs"
          icon={Sparkles}
          contextPill="96 Permutations"
          contextVariant="neutral"
          footnote="24 bands × 4 rows over top 20 basket patterns"
        />
      </div>

      {/* Explicit Cohort Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-hairline">
        <div className="inline-flex p-1 rounded-xl bg-surface-subtle border border-hairline" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={cohortMode === 'completion'}
            onClick={() => setCohortMode('completion')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2',
              cohortMode === 'completion'
                ? 'bg-brass/20 text-brass border border-brass/40 shadow-sm'
                : 'text-text-muted hover:text-text-primary'
            )}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Completion Cohort (483,608 Sessions)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={cohortMode === 'archived'}
            onClick={() => setCohortMode('archived')}
            className={cn(
              'px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2',
              cohortMode === 'archived'
                ? 'bg-brass/20 text-brass border border-brass/40 shadow-sm'
                : 'text-text-muted hover:text-text-primary'
            )}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Archived Association Run (Distinct Cohort)</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-text-subtle">
          Precomputed verified sweeps · Raw transaction log not scanned in browser
        </span>
      </div>

      {cohortMode === 'completion' ? (
        <div className="space-y-8">
          <NoticeBanner
            type="info"
            title="Completion Purchase-Only Cohort Scope"
            message="Each basket represents the distinct known main_category values purchased within one user_session (483,608 sessions total, including singletons). Because single-category electronics baskets dominate (73.9% of baskets), cross-category rules exhibit low confidence (≤4.38%) and lift (<0.13). The archived earlier association experiment is isolated in the second tab."
          />

          {/* Controls Bar */}
          <SurfaceCard variant="subtle" className="p-4">
            <div className="flex flex-wrap items-center gap-4 justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <label htmlFor="mining-fraction" className="block text-[10px] font-mono uppercase text-text-subtle mb-1">
                    Dataset Fraction
                  </label>
                  <select
                    id="mining-fraction"
                    value={fraction}
                    onChange={(e) => setFraction(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-mono text-text-primary outline-none focus:border-brass"
                  >
                    <option value={0.2}>20% (96,722 baskets)</option>
                    <option value={0.5}>50% (241,804 baskets)</option>
                    <option value={1.0}>100% (483,608 baskets)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="mining-support" className="block text-[10px] font-mono uppercase text-text-subtle mb-1">
                    Precomputed Min Support
                  </label>
                  <select
                    id="mining-support"
                    value={minSupport}
                    onChange={(e) => setMinSupport(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-mono text-text-primary outline-none focus:border-brass"
                  >
                    {supportOptions.map((s) => (
                      <option key={s} value={s}>
                        {(s * 100).toFixed(2)}% (min_support={s})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {(['seconds', 'candidates', 'scans'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setBenchMetric(m)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors capitalize',
                      benchMetric === m
                        ? 'bg-brass/20 text-brass border-brass/40 font-semibold'
                        : 'bg-surface text-text-muted border-hairline hover:text-text-primary'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </SurfaceCard>

          {/* 7-Algorithm Benchmark Chart & Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <SurfaceCard variant="default" className="lg:col-span-7">
              <SectionHeading
                title="7-Algorithm Scaling Benchmark"
                subtitle={`Comparing ${benchMetric} across 20%, 50%, and 100% basket fractions at min_support=${(minSupport * 100).toFixed(2)}%.`}
              />
              <div ref={benchChartRef} style={{ height: 290, width: '100%' }} />
              <p className="text-[11px] text-text-subtle mt-3 pt-2 border-t border-hairline/60">
                Benchmarks run on compressed weighted basket patterns; scan counts follow each algorithm&apos;s canonical pass convention.
              </p>
            </SurfaceCard>

            <SurfaceCard variant="default" className="lg:col-span-5">
              <SectionHeading
                title="Snapshot Comparison Table"
                subtitle={`Fraction ${Math.round(fraction * 100)}% · Support ${(minSupport * 100).toFixed(2)}%`}
              />
              <div className="overflow-x-auto rounded-lg border border-hairline">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 font-sans">Method</th>
                      <th className="py-2 px-3 text-right">Time (ms)</th>
                      <th className="py-2 px-3 text-right">Scans</th>
                      <th className="py-2 px-3 text-right">Candidates</th>
                      <th className="py-2 px-3 text-right">Itemsets</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60 text-[11px]">
                    {currentBenchmarkTable.map((row) => (
                      <tr key={row.method} className="hover:bg-surface-subtle/50">
                        <td className="py-2 px-3 font-sans font-medium text-text-primary">{row.method}</td>
                        <td className="py-2 px-3 text-right text-brass">{(row.seconds * 1000).toFixed(3)}</td>
                        <td className="py-2 px-3 text-right text-text-muted">{row.scans.toFixed(1)}</td>
                        <td className="py-2 px-3 text-right text-text-primary">{formatInteger(row.candidates)}</td>
                        <td className="py-2 px-3 text-right text-accent-emerald">{row.itemsets}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          </div>

          {/* Condensed Representations (A-Close & Pincer-Search) + Itemset Explorer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <SurfaceCard variant="default" className="lg:col-span-5 space-y-4">
              <SectionHeading
                title="Condensed Itemsets (A-Close & Pincer-Search)"
                subtitle="Exact verification at 100% cohort (supports 0.01% to 0.50%)."
                className="mb-2"
              />
              <div className="overflow-x-auto rounded-lg border border-hairline">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-2.5">Support</th>
                      <th className="py-2 px-2.5 text-right">Freq</th>
                      <th className="py-2 px-2.5 text-right">Closed</th>
                      <th className="py-2 px-2.5 text-right">Max</th>
                      <th className="py-2 px-2.5 text-right">A-Close Tests</th>
                      <th className="py-2 px-2.5 text-right">Pincer Tests</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60 text-[11px]">
                    {patternMiningBundle.condensedChecks.map((c) => (
                      <tr
                        key={c.min_support}
                        onClick={() => setMinSupport(c.min_support)}
                        className={cn(
                          'cursor-pointer transition-colors',
                          effectiveCondensedSupport === c.min_support ? 'bg-brass/15' : 'hover:bg-surface-subtle/40'
                        )}
                      >
                        <td className="py-2 px-2.5 font-bold text-brass">{(c.min_support * 100).toFixed(2)}%</td>
                        <td className="py-2 px-2.5 text-right text-text-primary">{c.frequent}</td>
                        <td className="py-2 px-2.5 text-right text-accent-emerald">{c.closed}</td>
                        <td className="py-2 px-2.5 text-right text-text-muted">{c.maximal}</td>
                        <td className="py-2 px-2.5 text-right text-text-muted">{c.a_close_tests}</td>
                        <td className="py-2 px-2.5 text-right text-text-muted">{c.pincer_tests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-text-subtle">
                Click any row above to inspect its frequent, Galois-closed, and maximal itemsets on the right.
              </p>
            </SurfaceCard>

            <SurfaceCard variant="default" className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <SectionHeading
                  title={`Itemset Explorer (${filteredItemsets.length} sets)`}
                  subtitle={`Support floor ${(effectiveCondensedSupport * 100).toFixed(2)}% · ${itemsetFilter} itemsets`}
                  className="mb-0"
                />
                <div className="inline-flex p-1 rounded-lg bg-surface-subtle border border-hairline">
                  {(['Frequent', 'Closed', 'Maximal'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setItemsetFilter(tab)}
                      className={cn(
                        'px-3 py-1 rounded text-xs font-medium transition-colors',
                        itemsetFilter === tab
                          ? 'bg-brass text-brass-dark font-semibold'
                          : 'text-text-muted hover:text-text-primary'
                      )}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto max-h-64 rounded-lg border border-hairline">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase sticky top-0">
                    <tr>
                      <th className="py-2 px-3 font-sans">Items</th>
                      <th className="py-2 px-3 text-right">Size</th>
                      <th className="py-2 px-3 text-right">Count</th>
                      <th className="py-2 px-3 text-right">Support</th>
                      <th className="py-2 px-3 text-center">Closed</th>
                      <th className="py-2 px-3 text-center">Maximal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60 text-[11px]">
                    {filteredItemsets.map((it) => (
                      <tr key={it.items} className="hover:bg-surface-subtle/40">
                        <td className="py-2 px-3 font-sans font-medium text-text-primary">{it.items}</td>
                        <td className="py-2 px-3 text-right text-text-muted">{it.size}</td>
                        <td className="py-2 px-3 text-right text-text-primary">{formatInteger(it.count)}</td>
                        <td className="py-2 px-3 text-right text-brass">{(it.support * 100).toFixed(3)}%</td>
                        <td className="py-2 px-3 text-center text-accent-emerald">{it.closed ? 'Yes' : '—'}</td>
                        <td className="py-2 px-3 text-center text-brass">{it.maximal ? 'Yes' : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          </div>

          {/* Support-Confidence Heatmap & Category Association Network */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <SurfaceCard variant="default" className="lg:col-span-6">
              <SectionHeading
                title="Support × Confidence Rule Count Heatmap"
                subtitle={`Number of rules satisfying thresholds across ${Math.round(fraction * 100)}% basket sample.`}
              />
              <div ref={heatmapChartRef} style={{ height: 280, width: '100%' }} />
            </SurfaceCard>

            <SurfaceCard variant="default" className="lg:col-span-6">
              <SectionHeading
                title="Category Association Network"
                subtitle="Directed rule graph for active filters (arrow thickness proportional to confidence)."
              />
              {networkRules.length > 0 ? (
                <div ref={networkChartRef} style={{ height: 280, width: '100%' }} />
              ) : (
                <div className="h-[280px] flex items-center justify-center rounded-xl bg-surface-subtle/50 border border-hairline text-xs text-text-muted px-6 text-center">
                  No exported association rules reach the selected support and confidence filters. Lower min_support to ≤ 0.20% or confidence to ≤ 4% to view rules.
                </div>
              )}
            </SurfaceCard>
          </div>

          {/* Association Rules Table with Interest Filters */}
          <SurfaceCard variant="default" className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <SectionHeading
                title={`Association Rules Explorer (${filteredCompletionRules.length} rules)`}
                subtitle="Includes support, confidence, lift, leverage, and conviction filters for the completion cohort."
                className="mb-0"
              />
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  <Filter className="w-3.5 h-3.5 text-brass" />
                  <label htmlFor="rule-conf">Min Conf:</label>
                  <select
                    id="rule-conf"
                    value={ruleMinConf}
                    onChange={(e) => setRuleMinConf(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-surface-subtle border border-hairline text-text-primary"
                  >
                    <option value={0.01}>1.0%</option>
                    <option value={0.02}>2.0%</option>
                    <option value={0.03}>3.0%</option>
                    <option value={0.04}>4.0%</option>
                    <option value={0.05}>5.0% (Empty test)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono">
                  <label htmlFor="rule-lift">Min Lift:</label>
                  <select
                    id="rule-lift"
                    value={ruleMinLift}
                    onChange={(e) => setRuleMinLift(Number(e.target.value))}
                    className="px-2 py-1 rounded bg-surface-subtle border border-hairline text-text-primary"
                  >
                    <option value={0}>All (≥ 0)</option>
                    <option value={0.05}>≥ 0.05</option>
                    <option value={0.1}>≥ 0.10</option>
                    <option value={1.0}>≥ 1.00</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleExportCompletionRules}
                  disabled={filteredCompletionRules.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brass text-brass-dark hover:bg-brass-hover disabled:opacity-40 text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {filteredCompletionRules.length === 0 ? (
              <div className="p-8 rounded-xl bg-surface-subtle/50 border border-hairline text-center text-xs text-text-muted">
                No exported completion rules satisfy min_support={(minSupport * 100).toFixed(2)}%, confidence ≥{' '}
                {(ruleMinConf * 100).toFixed(1)}%, and lift ≥ {ruleMinLift}. Try lowering thresholds (completion rules peak at 4.38% confidence and 0.122 lift).
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-hairline">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                    <tr>
                      <th className="py-2.5 px-3 font-sans">Antecedent</th>
                      <th className="py-2.5 px-3 font-sans">Consequent</th>
                      <th className="py-2.5 px-3 text-right">Count</th>
                      <th className="py-2.5 px-3 text-right">Support</th>
                      <th className="py-2.5 px-3 text-right">Confidence</th>
                      <th className="py-2.5 px-3 text-right">Lift</th>
                      <th className="py-2.5 px-3 text-right">Leverage</th>
                      <th className="py-2.5 px-3 text-right">Conviction</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60 text-[11px]">
                    {filteredCompletionRules.map((r, i) => (
                      <tr key={i} className="hover:bg-surface-subtle/40">
                        <td className="py-2.5 px-3 font-sans font-medium text-text-primary">{r.antecedent}</td>
                        <td className="py-2.5 px-3 font-sans text-brass font-medium">{r.consequent}</td>
                        <td className="py-2.5 px-3 text-right text-text-primary">{formatInteger(r.count)}</td>
                        <td className="py-2.5 px-3 text-right text-text-muted">{(r.support * 100).toFixed(3)}%</td>
                        <td className="py-2.5 px-3 text-right text-accent-emerald font-bold">{(r.confidence * 100).toFixed(2)}%</td>
                        <td className="py-2.5 px-3 text-right text-text-primary">{r.lift.toFixed(4)}</td>
                        <td className="py-2.5 px-3 text-right text-text-muted">{r.leverage.toFixed(5)}</td>
                        <td className="py-2.5 px-3 text-right text-text-muted">
                          {r.conviction === null ? '∞' : r.conviction.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SurfaceCard>

          {/* MinHash & Banded LSH Similarity */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <SurfaceCard variant="default" className="lg:col-span-6">
              <SectionHeading
                title="MinHash vs Exact Jaccard Similarity"
                subtitle="96 random permutations, 24 bands × 4 rows across top 20 frequent basket patterns (190 pairs)."
              />
              <div ref={minhashChartRef} style={{ height: 280, width: '100%' }} />
            </SurfaceCard>

            <SurfaceCard variant="default" className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <SectionHeading
                  title={`LSH Pair Inspector (${filteredLsh.length})`}
                  subtitle="Filter pairs flagged by 24×4 banded LSH."
                  className="mb-0"
                />
                <select
                  aria-label="Filter LSH pairs"
                  value={lshFilter}
                  onChange={(e) => setLshFilter(e.target.value as 'all' | 'candidates' | 'non_candidates')}
                  className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-hairline text-xs text-text-primary"
                >
                  <option value="all">All 190 pairs</option>
                  <option value="candidates">LSH Candidates only</option>
                  <option value="non_candidates">Non-Candidates only</option>
                </select>
              </div>
              <div className="overflow-x-auto max-h-72 rounded-lg border border-hairline">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase sticky top-0">
                    <tr>
                      <th className="py-2 px-2.5 font-sans">Left Pattern</th>
                      <th className="py-2 px-2.5 font-sans">Right Pattern</th>
                      <th className="py-2 px-2.5 text-right">Jaccard</th>
                      <th className="py-2 px-2.5 text-right">MinHash</th>
                      <th className="py-2 px-2.5 text-center">LSH</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60 text-[11px]">
                    {filteredLsh.slice(0, 60).map((row, idx) => (
                      <tr key={idx} className="hover:bg-surface-subtle/40">
                        <td className="py-1.5 px-2.5 font-sans text-text-primary">{row.left}</td>
                        <td className="py-1.5 px-2.5 font-sans text-text-muted">{row.right}</td>
                        <td className="py-1.5 px-2.5 text-right text-text-primary">{row.exact_jaccard.toFixed(3)}</td>
                        <td className="py-1.5 px-2.5 text-right text-brass">{row.minhash_similarity.toFixed(3)}</td>
                        <td className="py-1.5 px-2.5 text-center">
                          <span
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10px]',
                              row.lsh_candidate ? 'bg-accent-emerald/20 text-accent-emerald' : 'bg-surface text-text-subtle'
                            )}
                          >
                            {row.lsh_candidate ? 'Hit' : '—'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SurfaceCard>
          </div>
        </div>
      ) : (
        /* ARCHIVED ASSOCIATION EXPERIMENT TAB */
        <div className="space-y-8">
          <NoticeBanner
            type="warning"
            title="Archived Earlier Association Mining Experiment (Isolated Cohort)"
            message="These artifacts originate from the earlier /ecommerce/results/association_mining run and use a different basket definition than the 483,608-session completion cohort. Metrics are intentionally isolated and must not be merged."
          />

          <SurfaceCard variant="default" className="space-y-4">
            <SectionHeading
              title="Archived Apriori vs FP-Growth Comparison"
              subtitle="Exact comparison preserved from results/association_mining/algorithm_comparison.csv."
            />
            <div className="overflow-x-auto rounded-lg border border-hairline">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Min Support</th>
                    <th className="py-2.5 px-3 text-right">Frequent Itemsets</th>
                    <th className="py-2.5 px-3 text-right">Apriori Time (s)</th>
                    <th className="py-2.5 px-3 text-right">FP-Growth Time (s)</th>
                    <th className="py-2.5 px-3 text-right">Rules</th>
                    <th className="py-2.5 px-3 text-right">Rules Lift &gt; 1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/60 text-[11px]">
                  {patternMiningBundle.archived.algorithmComparison.map((row) => (
                    <tr key={row.min_support} className="hover:bg-surface-subtle/40">
                      <td className="py-2.5 px-3 font-bold text-brass">{(row.min_support * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3 text-right text-text-primary">{row.apriori_frequent_itemsets}</td>
                      <td className="py-2.5 px-3 text-right text-text-muted">{row.apriori_runtime_seconds.toFixed(3)}s</td>
                      <td className="py-2.5 px-3 text-right text-text-muted">{row.fpgrowth_runtime_seconds.toFixed(3)}s</td>
                      <td className="py-2.5 px-3 text-right text-accent-emerald">{row.apriori_rules}</td>
                      <td className="py-2.5 px-3 text-right text-brass font-bold">{row.apriori_rules_lift_gt_1}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          <SurfaceCard variant="default" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <SectionHeading
                title="Archived Association Rules & Network"
                subtitle="Filter by archived min_support_threshold (0.001, 0.002, 0.005)."
                className="mb-0"
              />
              <div className="flex items-center gap-3">
                <select
                  aria-label="Archived min support"
                  value={archivedSupport}
                  onChange={(e) => setArchivedSupport(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg bg-surface-subtle border border-hairline text-xs font-mono text-text-primary"
                >
                  <option value={0.001}>0.1% (0.001)</option>
                  <option value={0.002}>0.2% (0.002)</option>
                  <option value={0.005}>0.5% (0.005)</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportArchivedRules}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brass text-brass-dark hover:bg-brass-hover text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 overflow-x-auto rounded-lg border border-hairline">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                    <tr>
                      <th className="py-2 px-3 font-sans">Antecedent</th>
                      <th className="py-2 px-3 font-sans">Consequent</th>
                      <th className="py-2 px-3 text-right">Support</th>
                      <th className="py-2 px-3 text-right">Confidence</th>
                      <th className="py-2 px-3 text-right">Lift</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline/60 text-[11px]">
                    {patternMiningBundle.archived.associationRules
                      .filter((r) => r.min_support_threshold === archivedSupport)
                      .map((r, idx) => (
                        <tr key={idx} className="hover:bg-surface-subtle/40">
                          <td className="py-2 px-3 font-sans font-medium text-text-primary">{r.antecedent}</td>
                          <td className="py-2 px-3 font-sans text-brass">{r.consequent}</td>
                          <td className="py-2 px-3 text-right text-text-muted">{(r.support * 100).toFixed(2)}%</td>
                          <td className="py-2 px-3 text-right text-accent-emerald">{(r.confidence * 100).toFixed(2)}%</td>
                          <td className={cn('py-2 px-3 text-right font-bold', r.lift > 1 ? 'text-accent-emerald' : 'text-text-muted')}>
                            {r.lift.toFixed(3)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <div className="lg:col-span-5">
                <div ref={networkChartRef} style={{ height: 280, width: '100%' }} />
              </div>
            </div>
          </SurfaceCard>

          <SurfaceCard variant="default" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-lg bg-surface-subtle border border-hairline">
                {(['frequent', 'closed', 'maximal'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setArchivedItemsetTab(tab)}
                    className={cn(
                      'px-3 py-1 rounded text-xs font-medium capitalize transition-colors',
                      archivedItemsetTab === tab
                        ? 'bg-brass text-brass-dark font-semibold'
                        : 'text-text-muted hover:text-text-primary'
                    )}
                  >
                    {tab} Itemsets
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-text-subtle absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter archived itemsets..."
                  value={archivedSearch}
                  onChange={(e) => setArchivedSearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 rounded-lg bg-surface-subtle border border-hairline text-xs text-text-primary outline-none focus:border-brass"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-64 rounded-lg border border-hairline">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase sticky top-0">
                  <tr>
                    <th className="py-2 px-3 font-sans">Items</th>
                    <th className="py-2 px-3 text-right">Frequency</th>
                    <th className="py-2 px-3 text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/60 text-[11px]">
                  {archivedItems.slice(0, 80).map((it, idx) => (
                    <tr key={`${it.items}-${idx}`} className="hover:bg-surface-subtle/40">
                      <td className="py-1.5 px-3 font-sans text-text-primary">{it.items}</td>
                      <td className="py-1.5 px-3 text-right text-text-muted">{formatInteger(it.frequency)}</td>
                      <td className="py-1.5 px-3 text-right text-brass">{(it.support * 100).toFixed(3)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      )}
    </PageTransition>
  );
};
