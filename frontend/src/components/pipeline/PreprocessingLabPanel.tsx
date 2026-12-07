import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { useECharts } from '@/charts/useECharts';
import { preprocessingBundle } from '@/data/completion/preprocessing';
import { formatInteger, formatMonetaryValue } from '@/utils/formatters';
import {
  Sliders,
  Activity,
  Table2,
  Database,
  CheckCircle2,
  Layers,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type BinMetricKey = 'mean_absolute_change' | 'root_mean_square_change' | 'variance_ratio';

export const PreprocessingLabPanel: React.FC = () => {
  const {
    exactAudit,
    quality,
    existingModels,
    binSmoothing,
    priceSmoothingChecks,
    priceStemLeaf,
    dailyHaar,
    waveletMetrics,
    sessionCube,
    categoryDimension,
  } = preprocessingBundle;

  const [binScheme, setBinScheme] = useState<'Equal width' | 'Equal frequency'>('Equal width');
  const [binMetric, setBinMetric] = useState<BinMetricKey>('mean_absolute_change');
  const [selectedCategory, setSelectedCategory] = useState<string>('All categories');

  const binOptions = useMemo<echarts.EChartsOption>(() => {
    const filtered = binSmoothing.filter((r) => r.scheme === binScheme);
    const binCounts = Array.from(new Set(filtered.map((r) => r.requested_bins))).sort((a, b) => a - b);
    const methods: Array<'mean' | 'median' | 'boundary'> = ['mean', 'median', 'boundary'];
    const colors: Record<string, string> = {
      mean: '#8B5CF6',
      median: '#06B6D4',
      boundary: '#F59E0B',
    };

    const metricLabels: Record<BinMetricKey, string> = {
      mean_absolute_change: 'Mean Absolute Price Change (units)',
      root_mean_square_change: 'Root Mean Square Change (units)',
      variance_ratio: 'Smoothed / Original Variance Ratio',
    };

    return {
      tooltip: { trigger: 'axis' },
      legend: {
        top: 0,
        textStyle: { color: '#94A3B8', fontSize: 11 },
      },
      grid: { top: 38, right: 20, bottom: 32, left: 58, containLabel: false },
      xAxis: {
        type: 'category',
        data: binCounts.map((b) => `${b} bins`),
        axisLabel: { color: '#94A3B8', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        name: metricLabels[binMetric],
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: methods.map((method) => ({
        name: `${method[0].toUpperCase()}${method.slice(1)} smoothing`,
        type: 'line',
        smooth: 0.2,
        symbolSize: 7,
        lineStyle: { width: 2.5, color: colors[method] },
        itemStyle: { color: colors[method] },
        data: binCounts.map((b) => {
          const row = filtered.find((r) => r.requested_bins === b && r.smoothing === method);
          return row ? Number(row[binMetric].toFixed(4)) : 0;
        }),
      })),
    };
  }, [binSmoothing, binScheme, binMetric]);

  const haarOptions = useMemo<echarts.EChartsOption>(() => {
    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
      },
      legend: {
        top: 0,
        data: ['Actual Daily Revenue', 'Haar Top-25% Reconstruction (8/32 coeffs)'],
        textStyle: { color: '#94A3B8', fontSize: 11 },
      },
      grid: { top: 40, right: 20, bottom: 35, left: 65, containLabel: false },
      xAxis: {
        type: 'category',
        data: dailyHaar.map((d) => d.event_date.slice(5)),
        axisLabel: { color: '#94A3B8', fontSize: 10, rotate: 30 },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#94A3B8',
          fontSize: 10,
          formatter: (val: number) => `${(val / 1_000_000).toFixed(1)}M`,
        },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Actual Daily Revenue',
          type: 'line',
          data: dailyHaar.map((d) => Number(d.total_revenue.toFixed(2))),
          smooth: 0.25,
          lineStyle: { width: 2.5, color: '#06B6D4' },
          itemStyle: { color: '#06B6D4' },
        },
        {
          name: 'Haar Top-25% Reconstruction (8/32 coeffs)',
          type: 'line',
          step: 'end',
          data: dailyHaar.map((d) => Number(d.haar_top_quarter.toFixed(2))),
          lineStyle: { width: 2.5, color: '#DBB474', type: 'dashed' },
          itemStyle: { color: '#DBB474' },
        },
      ],
    };
  }, [dailyHaar]);

  const { containerRef: binChartRef } = useECharts({ options: binOptions });
  const { containerRef: haarChartRef } = useECharts({ options: haarOptions });

  const cubeCategories = useMemo(
    () => ['All categories', ...Array.from(new Set(sessionCube.map((r) => r.category))).sort()],
    [sessionCube]
  );

  const filteredCube = useMemo(() => {
    if (selectedCategory === 'All categories') return sessionCube;
    return sessionCube.filter((r) => r.category === selectedCategory);
  }, [sessionCube, selectedCategory]);

  const cubeSummary = useMemo(() => {
    const sessions = filteredCube.reduce((a, r) => a + r.sessions, 0);
    const purchases = filteredCube.reduce((a, r) => a + r.later_purchases, 0);
    return {
      sessions,
      purchases,
      rate: sessions > 0 ? (purchases / sessions) * 100 : 0,
    };
  }, [filteredCube]);

  return (
    <SurfaceCard variant="default" id="preprocessing-lab" className="p-6 sm:p-8 mb-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-brass">
            Section B2 · Signal Preprocessing, Wavelet Reduction & OLAP Cube
          </span>
          <SectionHeading
            title="KDD Preprocessing, Wavelet Compression & HDFS Readback"
            subtitle="Full-corpus Phase 6 verification (42,349,874 rows), equal-width/frequency price smoothing, Haar wavelet reduction, and 5-week × 14-category session cube."
            className="mb-0 mt-1"
          />
        </div>
        <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30 font-bold flex items-center gap-1.5 self-start sm:self-auto">
          <CheckCircle2 className="w-4 h-4" />
          <span>0 Extra Duplicates (Full 16-Col Audit)</span>
        </span>
      </div>

      {/* Exact Audit + Phase 6 Quality + HDFS Saved Models */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
              <Database className="w-4 h-4 text-brass" />
              <span>Phase 6 Full-Corpus Exact Audit & Quality Readback</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30">
              {exactAudit.seconds}s Spark Scan
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs font-mono">
            <div className="p-3 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">Audited Phase 6 Rows</span>
              <span className="text-base font-bold text-text-primary">{formatInteger(quality.rows)}</span>
            </div>
            <div className="p-3 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">Exact Duplicate Groups (16 Cols)</span>
              <span className="text-base font-bold text-accent-emerald">
                {exactAudit.duplicate_groups} groups · {exactAudit.extra_rows} extra
              </span>
            </div>
            <div className="p-3 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">Non-Positive Prices Remaining</span>
              <span className="text-base font-bold text-accent-emerald">{quality.nonpositive_prices}</span>
            </div>
            <div className="p-3 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">Verified Purchase Revenue</span>
              <span className="text-base font-bold text-brass">{formatMonetaryValue(quality.revenue, true)}</span>
            </div>
          </div>
          <p className="text-[11px] text-text-muted leading-relaxed">
            Window verified: <span className="font-mono text-text-primary">{quality.first_timestamp_utc}</span> to{' '}
            <span className="font-mono text-text-primary">{quality.last_timestamp_utc} UTC</span> · Unknown category rows:{' '}
            <span className="font-mono">{formatInteger(quality.unknown_category)}</span>. Unlike the historical raw 1% (0 dup) and 1M-block (28 dup) audits, this exact check groups every saved Phase 6 Parquet row across all 16 columns.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary flex items-center gap-2">
            <Layers className="w-4 h-4 text-brass" />
            <span>Saved HDFS Model Outputs Verification</span>
          </h3>
          <div className="overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface text-text-muted text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-3 font-sans">Parquet Output</th>
                  <th className="py-2 px-3 text-right">Rows</th>
                  <th className="py-2 px-3 text-right">Distinct Users</th>
                  <th className="py-2 px-3">Breakdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                {existingModels.map((m) => (
                  <tr key={m.output} className="hover:bg-surface/50">
                    <td className="py-2 px-3 font-semibold text-brass">{m.output}</td>
                    <td className="py-2 px-3 text-right text-text-primary">{formatInteger(m.rows)}</td>
                    <td className="py-2 px-3 text-right text-text-muted">{formatInteger(m.distinct_users)}</td>
                    <td className="py-2 px-3 text-text-subtle">
                      {m.clusters
                        ? m.clusters.map((c) => `C${c.cluster}: ${formatInteger(c.count)}`).join(' · ')
                        : `${m.columns.length} columns`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bin Smoothing + Price Skewness & Stem-Leaf */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <Sliders className="w-4 h-4 text-brass" />
                <span>Bin Discretization & Smoothing Comparisons</span>
              </h3>
              <p className="text-xs text-text-muted">
                Equal-width vs equal-frequency binning (k = 3, 5, 7, 10) across {formatInteger(priceSmoothingChecks.sample)} first-event prices.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['Equal width', 'Equal frequency'] as const).map((scheme) => (
                <button
                  key={scheme}
                  type="button"
                  onClick={() => setBinScheme(scheme)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors',
                    binScheme === scheme
                      ? 'bg-brass/20 text-brass border-brass/40 font-semibold'
                      : 'bg-surface text-text-muted border-hairline hover:text-text-primary'
                  )}
                >
                  {scheme}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['mean_absolute_change', 'Mean Abs Change'],
                ['root_mean_square_change', 'RMS Change'],
                ['variance_ratio', 'Variance Ratio'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setBinMetric(key)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors',
                  binMetric === key
                    ? 'bg-surface-elevated text-brass border-brass/40'
                    : 'bg-surface text-text-subtle border-hairline hover:text-text-primary'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div ref={binChartRef} style={{ height: 250, width: '100%' }} />
        </div>

        <div className="lg:col-span-5 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <h3 className="text-sm font-semibold text-text-primary">
            Price Clipping, Skewness & 25-Quantile Stem-and-Leaf
          </h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">Original Skew</span>
              <span className="font-bold text-accent-amber">+{priceSmoothingChecks.original_skew.toFixed(3)}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">IQR Clipped Skew ({formatInteger(priceSmoothingChecks.clipped_records)} rows)</span>
              <span className="font-bold text-text-primary">+{priceSmoothingChecks.clipped_skew.toFixed(3)}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">Sqrt(Price) Skew</span>
              <span className="font-bold text-text-primary">+{priceSmoothingChecks.sqrt_skew.toFixed(3)}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-surface border border-hairline">
              <span className="text-[10px] text-text-subtle block font-sans">log1p(Price) Skew</span>
              <span className="font-bold text-accent-emerald">{priceSmoothingChecks.log_skew.toFixed(3)}</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[11px] font-mono text-text-muted mb-1.5">
              <span>Stem-and-Leaf (5th–95th percentile, stem × 10 + leaf)</span>
              <span>IQR Upper Fence: {priceSmoothingChecks.upper_fence.toFixed(2)}</span>
            </div>
            <div className="p-3 rounded-lg bg-canvas-deep border border-hairline font-mono text-[11px] text-text-primary max-h-40 overflow-y-auto grid grid-cols-5 gap-x-2 gap-y-1">
              {priceStemLeaf.map((row, idx) => (
                <div key={idx} className="whitespace-nowrap">
                  <span className="text-brass font-bold">{row.stem}</span>
                  <span className="text-text-subtle mx-0.5">|</span>
                  <span>{row.leaf}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Haar Wavelet Reconstruction */}
      <div className="p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
              <Activity className="w-4 h-4 text-brass" />
              <span>Haar Wavelet Compression & Signal Reconstruction (32 Daily Revenue Series)</span>
            </h3>
            <p className="text-xs text-text-muted">
              Retaining the top 25% largest Haar coefficients ({waveletMetrics.retained} of {waveletMetrics.coefficients}) reconstructs daily purchase revenue with RMSE {formatMonetaryValue(waveletMetrics.reconstruction_rmse, true)}.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-brass/15 text-brass border border-brass/30 self-start sm:self-auto">
            4× Compression ({waveletMetrics.retained}/{waveletMetrics.coefficients} coeffs)
          </span>
        </div>

        <div ref={haarChartRef} style={{ height: 260, width: '100%' }} />
      </div>

      {/* Session Cube & Category Dimension Lookup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2">
                <Table2 className="w-4 h-4 text-brass" />
                <span>Weekly × Category Session Cube ({filteredCube.length} cells)</span>
              </h3>
              <p className="text-xs text-text-muted font-mono">
                {formatInteger(cubeSummary.sessions)} sessions · {formatInteger(cubeSummary.purchases)} later purchases ({cubeSummary.rate.toFixed(2)}%)
              </p>
            </div>
            <select
              aria-label="Filter session cube category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs text-text-primary outline-none focus:border-brass"
            >
              {cubeCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto max-h-72 rounded-lg border border-hairline">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface text-text-muted text-[10px] uppercase sticky top-0">
                <tr>
                  <th className="py-2 px-3 font-sans">Period (UTC Week)</th>
                  <th className="py-2 px-3 font-sans">Category</th>
                  <th className="py-2 px-3 text-right">Sessions</th>
                  <th className="py-2 px-3 text-right">Later Purchases</th>
                  <th className="py-2 px-3 text-right">Rate</th>
                  <th className="py-2 px-3 text-right">Avg First Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                {filteredCube.map((row) => {
                  const rate = row.sessions > 0 ? (row.later_purchases / row.sessions) * 100 : 0;
                  return (
                    <tr key={`${row.period}-${row.category}`} className="hover:bg-surface/40">
                      <td className="py-2 px-3 text-text-muted">{row.period}</td>
                      <td className="py-2 px-3 font-sans font-medium text-text-primary">{row.category}</td>
                      <td className="py-2 px-3 text-right text-text-primary">{formatInteger(row.sessions)}</td>
                      <td className="py-2 px-3 text-right text-accent-emerald">{formatInteger(row.later_purchases)}</td>
                      <td className="py-2 px-3 text-right text-brass">{rate.toFixed(2)}%</td>
                      <td className="py-2 px-3 text-right text-text-muted">
                        {formatMonetaryValue(row.avg_first_price, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-xl bg-surface-subtle/60 border border-hairline space-y-3">
          <h3 className="text-sm font-semibold text-text-primary">
            Category Dimension Lookup ({categoryDimension.length} keys)
          </h3>
          <p className="text-xs text-text-muted">
            Deterministic integer dimension keys joined onto the 92,586-session cube without row loss.
          </p>
          <div className="overflow-y-auto max-h-72 rounded-lg border border-hairline">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface text-text-muted text-[10px] uppercase sticky top-0">
                <tr>
                  <th className="py-2 px-3">Key</th>
                  <th className="py-2 px-3 font-sans">Category</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                {categoryDimension.map((d) => (
                  <tr key={d.category_key} className="hover:bg-surface/40">
                    <td className="py-2 px-3 text-brass font-bold">{d.category_key}</td>
                    <td className="py-2 px-3 font-sans text-text-primary">{d.category}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <NoticeBanner
        type="info"
        title="Cohort & Dimensional Join Scope"
        message="Exact duplicate verification and HDFS model readbacks cover the full 42,349,874-row Phase 6 Parquet corpus and 3,021,435 users. Bin smoothing, price skewness, stem-and-leaf, and the session cube operate on the deterministic 1% first-event session sample (92,586 sessions); category_dimension.csv derives from that same event log."
      />
    </SurfaceCard>
  );
};
