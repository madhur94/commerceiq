import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { useECharts } from '@/charts/useECharts';
import { clusteringExtensionBundle } from '@/data/completion/clusteringExtension';
import { formatInteger, formatMonetaryValue } from '@/utils/formatters';
import {
  GitBranch,
  Layers,
  Radar,
  Ruler,
  Image as ImageIcon,
  CheckCircle2,
  Network,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type LinkageMethod = 'average' | 'complete' | 'single';

function editDistance(a: string, b: string, allowSub: boolean): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : allowSub ? 1 : 2;
      cur.push(Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost));
    }
    prev = cur;
  }
  return prev[b.length];
}

export const SampleClusteringPanel: React.FC = () => {
  const {
    sampleSize,
    clusterMetrics,
    clusterProfiles,
    linkageLifetimes,
    lastLinkageMerges,
    truncatedDendrograms,
    dbscanGrid,
    distanceTraces,
  } = clusteringExtensionBundle;

  const [selectedMethod, setSelectedMethod] = useState<string>(clusterMetrics[0]?.method || 'Agglomerative single');
  const [selectedLinkage, setSelectedLinkage] = useState<LinkageMethod>('average');
  const [dendroView, setDendroView] = useState<'interactive' | 'original'>('interactive');
  const [selectedDbscanIdx, setSelectedDbscanIdx] = useState<number>(() =>
    Math.max(0, dbscanGrid.findIndex((r) => r.selected))
  );

  // Interactive distance sandbox state (defaults to verified distance_traces fixtures)
  const [ptAx, setPtAx] = useState<number>(5);
  const [ptAy, setPtAy] = useState<number>(5);
  const [ptBx, setPtBx] = useState<number>(9);
  const [ptBy, setPtBy] = useState<number>(8);
  const [strA, setStrA] = useState<string>('abcde');
  const [strB, setStrB] = useState<string>('bcduve');

  const methodProfiles = useMemo(
    () => clusterProfiles.filter((p) => p.method === selectedMethod),
    [clusterProfiles, selectedMethod]
  );

  const selectedDbscanRow = dbscanGrid[selectedDbscanIdx] ?? dbscanGrid[0];

  // Chart 1: 6-Method Silhouette & ARI Comparison
  const methodCompOptions = useMemo<echarts.EChartsOption>(
    () => ({
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 38, right: 20, bottom: 52, left: 48 },
      xAxis: {
        type: 'category',
        data: clusterMetrics.map((m) => m.method.replace('Agglomerative ', 'Agg. ')),
        axisLabel: { color: '#94A3B8', fontSize: 10, rotate: 18 },
      },
      yAxis: {
        type: 'value',
        max: 1.05,
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Silhouette Score',
          type: 'bar',
          data: clusterMetrics.map((m) => Number(m.silhouette.toFixed(4))),
          itemStyle: { color: '#DBB474', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'ARI vs Sample K-Means',
          type: 'bar',
          data: clusterMetrics.map((m) => Number(m.adjusted_rand_vs_sample_kmeans.toFixed(4))),
          itemStyle: { color: '#06B6D4', borderRadius: [4, 4, 0, 0] },
        },
      ],
    }),
    [clusterMetrics]
  );

  // Chart 2: Linkage Lifetimes (K=2..8)
  const lifetimeOptions = useMemo<echarts.EChartsOption>(() => {
    const ks = Array.from(new Set(linkageLifetimes.map((l) => l.clusters))).sort((a, b) => a - b);
    const colors: Record<LinkageMethod, string> = {
      single: '#8B5CF6',
      complete: '#DBB474',
      average: '#06B6D4',
    };

    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 52, right: 20, bottom: 32, left: 48 },
      xAxis: {
        type: 'category',
        data: ks.map((k) => `K=${k}`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        name: 'Lifetime (death − birth)',
        nameGap: 10,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: (['single', 'complete', 'average'] as const).map((linkage) => ({
        name: `${linkage[0].toUpperCase()}${linkage.slice(1)} linkage`,
        type: 'bar',
        itemStyle: { color: colors[linkage], borderRadius: [3, 3, 0, 0] },
        data: ks.map((k) => {
          const row = linkageLifetimes.find((r) => r.linkage === linkage && r.clusters === k);
          return row ? Number(row.lifetime.toFixed(4)) : 0;
        }),
      })),
    };
  }, [linkageLifetimes]);

  // Chart 3: Interactive Truncated Dendrogram Tree (p=16 leaves)
  const dendroOptions = useMemo<echarts.EChartsOption>(() => {
    const treeData = truncatedDendrograms[selectedLinkage];
    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { data: { name: string; height: number; members: number; isLeaf: boolean } };
          return `<div class="text-xs font-mono"><strong>${p.data.name}</strong><br/>Members: ${formatInteger(p.data.members)}<br/>Merge Height: ${p.data.height.toFixed(4)}</div>`;
        },
      },
      series: [
        {
          type: 'tree',
          data: [treeData],
          orient: 'TB',
          top: '8%',
          left: '4%',
          bottom: '16%',
          right: '4%',
          symbolSize: 8,
          edgeShape: 'polyline',
          roam: true,
          initialTreeDepth: 6,
          itemStyle: {
            color: '#DBB474',
            borderColor: '#F2EEE0',
          },
          lineStyle: {
            color: '#43695B',
            width: 1.5,
          },
          label: {
            position: 'top',
            fontSize: 9,
            color: '#AABCAF',
            formatter: (params: unknown) => {
              const p = params as { data: { isLeaf: boolean; members: number; height: number } };
              return p.data.isLeaf ? `(${p.data.members})` : `${p.data.height.toFixed(1)}`;
            },
          },
          leaves: {
            label: {
              position: 'bottom',
              rotate: -35,
              verticalAlign: 'middle',
              align: 'right',
              color: '#F2EEE0',
              fontSize: 9,
            },
            itemStyle: {
              color: '#06B6D4',
            },
          },
        },
      ],
    };
  }, [truncatedDendrograms, selectedLinkage]);

  // Chart 4: DBSCAN Grid Scatter
  const dbscanOptions = useMemo<echarts.EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { value: number[] };
          return `<div class="text-xs font-mono">min_pts=${p.value[2]}, q=${p.value[3]}<br/>eps=${p.value[0].toFixed(3)}<br/>Silhouette: ${p.value[1].toFixed(4)}<br/>Coverage: ${(p.value[4] * 100).toFixed(2)}%${p.value[5] === 1 ? '<br/><strong class="text-emerald-400">Selected Optimal</strong>' : ''}</div>`;
        },
      },
      grid: { top: 28, right: 24, bottom: 38, left: 52 },
      xAxis: {
        type: 'value',
        name: 'Epsilon (eps)',
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        name: 'Cluster Silhouette',
        min: 0,
        max: 0.5,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (val: number[]) => 10 + val[4] * 14,
          data: dbscanGrid
            .filter((r) => r.cluster_silhouette !== null)
            .map((r) => ({
              value: [r.epsilon, r.cluster_silhouette!, r.min_points, r.epsilon_percentile, r.coverage, r.selected ? 1 : 0],
              itemStyle: {
                color: r.selected ? '#10B981' : r.min_points === 10 ? '#DBB474' : '#06B6D4',
                borderColor: r.selected ? '#F2EEE0' : 'transparent',
                borderWidth: r.selected ? 2 : 0,
              },
            })),
        },
      ],
    };
  }, [dbscanGrid]);

  const { containerRef: methodCompRef } = useECharts({ options: methodCompOptions });
  const { containerRef: lifetimeRef } = useECharts({ options: lifetimeOptions });
  const { containerRef: dendroRef } = useECharts({ options: dendroOptions });
  const { containerRef: dbscanRef } = useECharts({ options: dbscanOptions });

  const liveDistances = useMemo(() => {
    const dx = Math.abs(ptAx - ptBx);
    const dy = Math.abs(ptAy - ptBy);
    return {
      l1: dx + dy,
      l2: Math.hypot(dx, dy),
      linf: Math.max(dx, dy),
      levenshtein: editDistance(strA, strB, true),
      indel: editDistance(strA, strB, false),
    };
  }, [ptAx, ptAy, ptBx, ptBy, strA, strB]);

  return (
    <SurfaceCard variant="default" id="sample-clustering" className="p-6 sm:p-8 mb-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brass">
            Section H · Syllabus Module 8 · Sample-Based Advanced Clustering
          </span>
          <SectionHeading
            title="Hierarchical Linkages, Divisive K-Means, DBSCAN & Distance Geometry"
            subtitle={`Evaluated on a deterministic ${formatInteger(sampleSize)}-user HDFS sample across 10 log1p-standardized behavioral features.`}
            className="mb-0 mt-1"
          />
        </div>
        <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-brass/15 text-brass border border-brass/30 font-bold self-start sm:self-auto">
          2,500-User Sample Cohort
        </span>
      </div>

      {/* Explicit Scope Distinction Banner */}
      <NoticeBanner
        type="warning"
        title="Scope Boundary: 2,500-User Sample vs. 3,021,434-User Population"
        message="Sections A–G above present the full-population K=2 segmentation (3,021,434 users, Silhouette 0.81115). Because O(N²) agglomerative linkages and density sweeps are intractable at 3M scale in memory, Section H evaluates a reproducible 2,500-user sample (ordered by xxhash64(user_id)). Results from the two cohorts must not be compared directly as identical populations."
      />

      {/* 6-Method Comparison + Cluster Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-3">
          <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
            <Radar className="w-4 h-4 text-brass" />
            <span>6-Method Silhouette & ARI Comparison</span>
          </h3>
          <div ref={methodCompRef} style={{ height: 270, width: '100%' }} />
        </div>

        <div className="lg:col-span-6 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Layers className="w-4 h-4 text-brass" />
              <span>Cluster Profiles ({selectedMethod})</span>
            </h3>
            <select
              aria-label="Select clustering method"
              value={selectedMethod}
              onChange={(e) => setSelectedMethod(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-surface border border-hairline text-xs text-text-primary outline-none focus:border-brass"
            >
              {clusterMetrics.map((m) => (
                <option key={m.method} value={m.method}>
                  {m.method} (Sil: {m.silhouette.toFixed(3)})
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface text-text-muted text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-3">Cluster</th>
                  <th className="py-2 px-3 text-right">Users</th>
                  <th className="py-2 px-3 text-right">Avg Events</th>
                  <th className="py-2 px-3 text-right">Avg Purchases</th>
                  <th className="py-2 px-3 text-right">Avg Revenue</th>
                  <th className="py-2 px-3 text-right">Avg Sessions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                {methodProfiles.map((p) => (
                  <tr key={p.cluster} className="hover:bg-surface/40">
                    <td className="py-2 px-3 font-bold text-brass">
                      {p.cluster === -1 ? 'Noise (-1)' : `Cluster ${p.cluster}`}
                    </td>
                    <td className="py-2 px-3 text-right text-text-primary">{formatInteger(p.users)}</td>
                    <td className="py-2 px-3 text-right text-text-muted">{p.avg_events.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right text-accent-emerald">{p.avg_purchases.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right text-text-primary">{formatMonetaryValue(p.avg_revenue, true)}</td>
                    <td className="py-2 px-3 text-right text-text-muted">{p.avg_sessions.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-text-muted leading-relaxed">
            Single and Average linkage achieve higher silhouette scores (0.679 / 0.580) primarily by isolating 1–2 extreme users into singleton clusters (chaining), whereas Divisive Bisecting K-Means (ARI 0.681 vs Sample K-Means) yields balanced structural cohorts.
          </p>
        </div>
      </div>

      {/* Dendrograms & Linkage Lifetimes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-brass" />
                <span>Agglomerative Truncated Dendrogram (Top 16 Groups)</span>
              </h3>
              <p className="text-xs text-text-muted">
                Switch between Single, Complete, and Average truncated trees or inspect the original SciPy plot.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['interactive', 'original'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDendroView(mode)}
                  className={cn(
                    'px-2.5 py-1 rounded text-[11px] font-medium border transition-colors flex items-center gap-1',
                    dendroView === mode
                      ? 'bg-brass text-brass-dark border-brass font-semibold'
                      : 'bg-surface text-text-muted border-hairline hover:text-text-primary'
                  )}
                >
                  {mode === 'original' && <ImageIcon className="w-3 h-3" />}
                  <span>{mode === 'interactive' ? 'Interactive ECharts' : 'Original SciPy PNG'}</span>
                </button>
              ))}
            </div>
          </div>

          {dendroView === 'interactive' ? (
            <>
              <div className="flex items-center gap-2">
                {(['average', 'complete', 'single'] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setSelectedLinkage(l)}
                    className={cn(
                      'px-3 py-1 rounded-lg text-xs font-mono border capitalize transition-colors',
                      selectedLinkage === l
                        ? 'bg-brass/20 text-brass border-brass/40 font-bold'
                        : 'bg-surface text-text-muted border-hairline hover:text-text-primary'
                    )}
                  >
                    {l} linkage
                  </button>
                ))}
              </div>
              <div ref={dendroRef} style={{ height: 300, width: '100%' }} />
            </>
          ) : (
            <div className="rounded-lg overflow-hidden border border-hairline bg-white p-2">
              <img
                src="/visualizations/completion/average_dendrogram.png"
                alt="Average linkage dendrogram across 2,500 sampled users"
                className="w-full h-auto object-contain max-h-[330px] mx-auto"
              />
            </div>
          )}
        </div>

        <div className="lg:col-span-5 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <h3 className="text-sm font-semibold text-text-primary">
            Linkage Cluster Lifetimes (K = 2 to 8) & Top Merges
          </h3>
          <div ref={lifetimeRef} style={{ height: 220, width: '100%' }} />

          <div className="overflow-x-auto max-h-36 rounded-lg border border-hairline">
            <table className="w-full text-left text-[11px] font-mono">
              <thead className="bg-surface text-text-muted text-[10px] uppercase sticky top-0">
                <tr>
                  <th className="py-1.5 px-2.5">Linkage</th>
                  <th className="py-1.5 px-2.5 text-right">Merge #</th>
                  <th className="py-1.5 px-2.5 text-right">Height</th>
                  <th className="py-1.5 px-2.5 text-right">Members</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60">
                {lastLinkageMerges
                  .filter((m) => m.linkage === selectedLinkage)
                  .map((m) => (
                    <tr key={`${m.linkage}-${m.merge}`}>
                      <td className="py-1.5 px-2.5 capitalize text-brass">{m.linkage}</td>
                      <td className="py-1.5 px-2.5 text-right text-text-muted">{m.merge}</td>
                      <td className="py-1.5 px-2.5 text-right text-text-primary">{m.height.toFixed(4)}</td>
                      <td className="py-1.5 px-2.5 text-right text-accent-emerald">{formatInteger(m.members)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* DBSCAN Sensitivity Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-3">
          <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
            <Network className="w-4 h-4 text-brass" />
            <span>DBSCAN Parameter Sensitivity (12 Precomputed Grid Runs)</span>
          </h3>
          <p className="text-xs text-text-muted">
            Optimal run selected by maximizing silhouette × coverage subject to coverage ≥ 70%: <strong className="text-accent-emerald">min_points=10, eps=2.174</strong>.
          </p>
          <div ref={dbscanRef} style={{ height: 240, width: '100%' }} />
        </div>

        <div className="lg:col-span-6 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-text-primary">Core, Border & Noise Breakdown</h3>
            <select
              aria-label="Select DBSCAN grid run"
              value={selectedDbscanIdx}
              onChange={(e) => setSelectedDbscanIdx(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg bg-surface border border-hairline text-xs font-mono text-text-primary"
            >
              {dbscanGrid.map((r, idx) => (
                <option key={idx} value={idx}>
                  min_pts={r.min_points} · q={r.epsilon_percentile} (eps={r.epsilon.toFixed(2)}){r.selected ? ' ★ Selected' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center font-mono">
            <div className="p-3 rounded-lg bg-accent-emerald/10 border border-accent-emerald/30">
              <span className="text-[10px] text-text-subtle block uppercase">Core Points</span>
              <span className="text-lg font-bold text-accent-emerald">{formatInteger(selectedDbscanRow.core)}</span>
            </div>
            <div className="p-3 rounded-lg bg-brass/15 border border-brass/30">
              <span className="text-[10px] text-text-subtle block uppercase">Border Points</span>
              <span className="text-lg font-bold text-brass">{formatInteger(selectedDbscanRow.border)}</span>
            </div>
            <div className="p-3 rounded-lg bg-accent-rose/10 border border-accent-rose/30">
              <span className="text-[10px] text-text-subtle block uppercase">Noise Points</span>
              <span className="text-lg font-bold text-accent-rose">{formatInteger(selectedDbscanRow.noise)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-surface border border-hairline flex justify-between">
              <span className="text-text-muted">Clusters Found:</span>
              <span className="text-text-primary font-bold">{selectedDbscanRow.clusters}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-hairline flex justify-between">
              <span className="text-text-muted">Coverage:</span>
              <span className="text-text-primary font-bold">{(selectedDbscanRow.coverage * 100).toFixed(2)}%</span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-hairline flex justify-between">
              <span className="text-text-muted">Silhouette:</span>
              <span className="text-brass font-bold">
                {selectedDbscanRow.cluster_silhouette !== null
                  ? selectedDbscanRow.cluster_silhouette.toFixed(4)
                  : 'N/A (1 cluster)'}
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-hairline flex justify-between items-center">
              <span className="text-text-muted">Selected:</span>
              <span className={cn('font-bold flex items-center gap-1', selectedDbscanRow.selected ? 'text-accent-emerald' : 'text-text-subtle')}>
                {selectedDbscanRow.selected && <CheckCircle2 className="w-3.5 h-3.5" />}
                {selectedDbscanRow.selected ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Distance & Similarity Metrics + Lightweight Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-3">
          <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
            <Ruler className="w-4 h-4 text-brass" />
            <span>Verified Distance & Similarity Reference Fixtures (8 Metrics)</span>
          </h3>
          <div className="overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface text-text-muted text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-3 font-sans">Metric</th>
                  <th className="py-2 px-3">Operands</th>
                  <th className="py-2 px-3 text-right">Value</th>
                  <th className="py-2 px-3">Unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                {distanceTraces.map((d) => (
                  <tr key={d.metric} className="hover:bg-surface/40">
                    <td className="py-2 px-3 font-sans font-medium text-text-primary">{d.metric}</td>
                    <td className="py-2 px-3 text-text-muted">{d.operands}</td>
                    <td className="py-2 px-3 text-right text-brass font-bold">{d.value.toFixed(4)}</td>
                    <td className="py-2 px-3 text-text-subtle">{d.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <h3 className="text-sm font-semibold text-text-primary">
            Interactive Distance & Edit-Distance Sandbox
          </h3>
          <p className="text-xs text-text-muted">
            Defaults match the verified `(5,5), (9,8)` and `abcde, bcduve` fixtures; adjust values to compute exact distances client-side.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div>
              <label className="text-[10px] text-text-subtle block">A.x</label>
              <input type="number" value={ptAx} onChange={(e) => setPtAx(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded bg-surface border border-hairline text-text-primary" />
            </div>
            <div>
              <label className="text-[10px] text-text-subtle block">A.y</label>
              <input type="number" value={ptAy} onChange={(e) => setPtAy(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded bg-surface border border-hairline text-text-primary" />
            </div>
            <div>
              <label className="text-[10px] text-text-subtle block">B.x</label>
              <input type="number" value={ptBx} onChange={(e) => setPtBx(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded bg-surface border border-hairline text-text-primary" />
            </div>
            <div>
              <label className="text-[10px] text-text-subtle block">B.y</label>
              <input type="number" value={ptBy} onChange={(e) => setPtBy(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded bg-surface border border-hairline text-text-primary" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
            <div className="p-2.5 rounded bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block">L1 Manhattan</span>
              <span className="font-bold text-brass">{liveDistances.l1.toFixed(2)}</span>
            </div>
            <div className="p-2.5 rounded bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block">L2 Euclidean</span>
              <span className="font-bold text-brass">{liveDistances.l2.toFixed(4)}</span>
            </div>
            <div className="p-2.5 rounded bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block">L∞ Chebyshev</span>
              <span className="font-bold text-brass">{liveDistances.linf.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div>
              <label className="text-[10px] text-text-subtle block">String A</label>
              <input type="text" value={strA} onChange={(e) => setStrA(e.target.value)} className="w-full px-2.5 py-1 rounded bg-surface border border-hairline text-text-primary" />
            </div>
            <div>
              <label className="text-[10px] text-text-subtle block">String B</label>
              <input type="text" value={strB} onChange={(e) => setStrB(e.target.value)} className="w-full px-2.5 py-1 rounded bg-surface border border-hairline text-text-primary" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-center font-mono text-xs">
            <div className="p-2.5 rounded bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block">Levenshtein (Sub=1)</span>
              <span className="font-bold text-accent-emerald">{liveDistances.levenshtein} edits</span>
            </div>
            <div className="p-2.5 rounded bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block">Insert/Delete Only (Sub=2)</span>
              <span className="font-bold text-accent-emerald">{liveDistances.indel} edits</span>
            </div>
          </div>
        </div>
      </div>
    </SurfaceCard>
  );
};
