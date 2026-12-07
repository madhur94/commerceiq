import React, { useMemo, useState } from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { StatusIndicator } from '@/components/common/StatusIndicator';
import { useECharts } from '@/charts/useECharts';
import { predictorModel } from '@/data/completion/predictor';
import { scorePurchase, WEEKDAY_OPTIONS } from '@/utils/purchasePredictor';
import type { FirstEventAction, SparkWeekday } from '@/types/predictor';
import {
  Calculator,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Sliders,
  Sparkles,
  ArrowRight,
  Info,
} from 'lucide-react';
import type * as echarts from 'echarts';
import { cn } from '@/utils/cn';

const SCENARIO_PRESETS: Array<{
  label: string;
  price: number;
  hour: number;
  weekday: SparkWeekday;
  event: FirstEventAction;
  category: string;
  brand: string;
}> = [
  {
    label: 'Median Baseline',
    price: 179.84,
    hour: 14,
    weekday: 2,
    event: 'view',
    category: 'electronics',
    brand: 'apple',
  },
  {
    label: 'Cart-First Flagship',
    price: 689.0,
    hour: 14,
    weekday: 4,
    event: 'cart',
    category: 'electronics',
    brand: 'samsung',
  },
  {
    label: 'Weekend Unknown Browse',
    price: 42.5,
    hour: 21,
    weekday: 1,
    event: 'view',
    category: 'Unknown',
    brand: 'Unknown',
  },
  {
    label: 'Out-of-Range High',
    price: 3500.0,
    hour: 15,
    weekday: 5,
    event: 'cart',
    category: 'computers',
    brand: 'Other',
  },
];

export const PurchasePredictorView: React.FC = () => {
  const [price, setPrice] = useState<number>(179.84);
  const [hour, setHour] = useState<number>(14);
  const [weekday, setWeekday] = useState<SparkWeekday>(2); // Monday
  const [event, setEvent] = useState<FirstEventAction>('view');
  const [category, setCategory] = useState<string>('electronics');
  const [brand, setBrand] = useState<string>('apple');

  const categoryOptions = useMemo(() => [...predictorModel.categories, 'Other'], []);
  const brandOptions = useMemo(() => [...predictorModel.brands, 'Other'], []);

  const result = useMemo(
    () =>
      scorePurchase(predictorModel, {
        price,
        hour,
        weekday,
        event,
        category,
        brand,
      }),
    [price, hour, weekday, event, category, brand]
  );

  const chartOptions = useMemo<echarts.EChartsOption>(() => {
    const cartPct = Number((result.cartProb * 100).toFixed(2));
    const nbPct = Number((result.nbProb * 100).toFixed(2));
    const cartThreshPct = Number((result.cartThreshold * 100).toFixed(2));
    const nbThreshPct = Number((result.nbThreshold * 100).toFixed(2));
    const maxVal = Math.max(25, Math.ceil(Math.max(cartPct, nbPct, nbThreshPct) + 5));

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const items = params as Array<{ name: string; value: number; seriesName: string }>;
          if (!items || !items.length) return '';
          return items
            .map(
              (item) =>
                `<div class="text-xs font-mono"><span class="text-slate-300">${item.name} (${item.seriesName}):</span> <strong class="text-amber-300">${item.value.toFixed(2)}%</strong></div>`
            )
            .join('');
        },
      },
      legend: {
        top: 0,
        data: ['Estimated Score (%)', 'Validation Threshold (%)'],
        textStyle: { color: '#94A3B8', fontSize: 11 },
      },
      grid: { top: 48, right: 28, bottom: 28, left: 155, containLabel: false },
      xAxis: {
        type: 'value',
        max: maxVal,
        axisLabel: { formatter: '{value}%', color: '#94A3B8', fontSize: 11 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: ['Categorical Naive Bayes', 'CART Decision Tree'],
        axisLabel: { color: '#E2E8F0', fontSize: 11 },
      },
      series: [
        {
          name: 'Estimated Score (%)',
          type: 'bar',
          barWidth: 18,
          data: [
            {
              value: nbPct,
              itemStyle: { color: result.nbAboveThreshold ? '#10B981' : '#8B5CF6', borderRadius: [0, 4, 4, 0] },
            },
            {
              value: cartPct,
              itemStyle: { color: result.cartAboveThreshold ? '#10B981' : '#06B6D4', borderRadius: [0, 4, 4, 0] },
            },
          ],
          markLine: {
            symbol: ['none', 'none'],
            data: [
              {
                xAxis: 6.68,
                lineStyle: { color: '#F59E0B', type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  formatter: '6.68% Base Rate',
                  position: 'end',
                  color: '#F59E0B',
                  fontSize: 10,
                },
              },
            ],
          },
        },
        {
          name: 'Validation Threshold (%)',
          type: 'bar',
          barWidth: 10,
          data: [nbThreshPct, cartThreshPct],
          itemStyle: { color: 'rgba(219, 180, 116, 0.75)', borderRadius: [0, 3, 3, 0] },
        },
      ],
    };
  }, [result]);

  const { containerRef } = useECharts({ options: chartOptions });

  const applyPreset = (preset: (typeof SCENARIO_PRESETS)[number]) => {
    setPrice(preset.price);
    setHour(preset.hour);
    setWeekday(preset.weekday);
    setEvent(preset.event);
    setCategory(preset.category);
    setBrand(preset.brand);
  };

  const priceBinRanges = [
    `< ${predictorModel.cuts[0]}`,
    `${predictorModel.cuts[0]} – ${predictorModel.cuts[1]}`,
    `${predictorModel.cuts[1]} – ${predictorModel.cuts[2]}`,
    `${predictorModel.cuts[2]} – ${predictorModel.cuts[3]}`,
    `>= ${predictorModel.cuts[3]}`,
  ];

  const hourBinRanges = ['00:00–05:59', '06:00–11:59', '12:00–17:59', '18:00–23:59'];

  return (
    <PageTransition>
      <PageHeader
        title="Client-Side Purchase Predictor"
        category="Portable Inference Engine · CART & Naive Bayes"
        description="Estimate whether a session whose first observed action is a view or cart event will record a purchase later in the same session. Scored deterministically in-browser from predictor.json with zero backend calls."
        badge={<StatusIndicator status="verified" label="1e-12 Python Parity Verified" />}
      />

      {/* Preset Scenario Bar */}
      <SurfaceCard variant="subtle" className="mb-6 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-text-muted">
            <Sparkles className="w-4 h-4 text-brass" />
            <span>Quick Scenarios:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-elevated border border-hairline hover:border-brass/40 text-xs font-medium text-text-primary transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </SurfaceCard>

      {/* Main Split: Form Controls (5 cols) + Prediction Outputs (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Left: Input Form */}
        <SurfaceCard variant="elevated" className="lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-brass" />
              <h2 className="text-base font-semibold text-text-primary">First-Event Scenario Inputs</h2>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30">
              Live Scoring
            </span>
          </div>

          {/* Price */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="predictor-price" className="font-medium text-text-primary">
                First Product Price (monetary units)
              </label>
              <span className="font-mono text-text-subtle">
                Train range: {predictorModel.price_min} – {predictorModel.price_max}
              </span>
            </div>
            <input
              id="predictor-price"
              type="number"
              min={0.01}
              step={1}
              value={Number.isNaN(price) ? '' : price}
              onChange={(e) => setPrice(Math.max(0.01, Number(e.target.value) || 0.01))}
              className="w-full px-3 py-2 rounded-lg bg-surface-subtle border border-hairline focus:border-brass text-sm font-mono text-text-primary outline-none"
            />
            {result.priceOutOfRange && (
              <div
                role="alert"
                className="mt-2 p-2.5 rounded-lg bg-accent-amber/10 border border-accent-amber/30 text-xs text-accent-amber flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>
                  Price ({price} units) is outside the training range ({predictorModel.price_min}–{predictorModel.price_max} units). Interpret the estimate cautiously.
                </span>
              </div>
            )}
          </div>

          {/* Hour Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="predictor-hour" className="font-medium text-text-primary">
                Hour of First Event (UTC)
              </label>
              <span className="font-mono font-bold text-brass">
                {String(hour).padStart(2, '0')}:00 UTC (Bin {result.engineered.hourBin})
              </span>
            </div>
            <input
              id="predictor-hour"
              type="range"
              min={0}
              max={23}
              step={1}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
              className="w-full accent-[#DBB474] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-text-subtle mt-1">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:00</span>
            </div>
          </div>

          {/* Weekday & Action */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="predictor-weekday" className="block text-xs font-medium text-text-primary mb-1.5">
                Weekday (UTC)
              </label>
              <select
                id="predictor-weekday"
                value={weekday}
                onChange={(e) => setWeekday(Number(e.target.value) as SparkWeekday)}
                className="w-full px-3 py-2 rounded-lg bg-surface-subtle border border-hairline text-sm text-text-primary outline-none focus:border-brass"
              >
                {WEEKDAY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} {opt.value === 1 || opt.value === 7 ? '(Weekend)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="predictor-event" className="block text-xs font-medium text-text-primary mb-1.5">
                First Action
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-surface-subtle border border-hairline">
                {(['view', 'cart'] as const).map((act) => (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setEvent(act)}
                    className={cn(
                      'py-1.5 rounded-md text-xs font-mono font-semibold uppercase transition-colors',
                      event === act
                        ? 'bg-brass text-brass-dark shadow-sm'
                        : 'text-text-muted hover:text-text-primary'
                    )}
                  >
                    {act}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category & Brand */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="predictor-category" className="block text-xs font-medium text-text-primary mb-1.5">
                Product Category
              </label>
              <select
                id="predictor-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface-subtle border border-hairline text-sm text-text-primary outline-none focus:border-brass"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-text-subtle mt-1">
                Top 7 training categories + Unknown + Other fallback.
              </p>
            </div>

            <div>
              <label htmlFor="predictor-brand" className="block text-xs font-medium text-text-primary mb-1.5">
                Brand
              </label>
              <select
                id="predictor-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface-subtle border border-hairline text-sm text-text-primary outline-none focus:border-brass"
              >
                {brandOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-text-subtle mt-1">
                Top 10 training brands + Unknown + Other fallback.
              </p>
            </div>
          </div>
        </SurfaceCard>

        {/* Right: Dual Model Score Output */}
        <SurfaceCard variant="default" className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div>
            <SectionHeading
              title="Model Probability Estimates & Threshold Decision"
              subtitle="Uncalibrated probability of a strictly later purchase in the same session (test base rate: 6.68%)."
              className="mb-4"
            />

            {/* Two Score Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              {/* CART Card */}
              <div
                className={cn(
                  'p-4 rounded-xl border transition-colors',
                  result.cartAboveThreshold
                    ? 'bg-accent-emerald/10 border-accent-emerald/35'
                    : 'bg-surface-subtle border-hairline'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    CART Decision Tree
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border',
                      result.cartAboveThreshold
                        ? 'bg-accent-emerald/20 text-accent-emerald border-accent-emerald/30'
                        : 'bg-surface text-text-muted border-hairline'
                    )}
                  >
                    {result.cartAboveThreshold ? 'Above Threshold' : 'Below Threshold'}
                  </span>
                </div>

                <div className="text-3xl font-bold font-mono text-text-primary my-1" data-testid="cart-score-value">
                  {(result.cartProb * 100).toFixed(2)}%
                </div>

                <div className="text-xs text-text-muted font-mono space-y-1 mt-3 pt-2.5 border-t border-hairline/60">
                  <div className="flex justify-between">
                    <span>Validation threshold:</span>
                    <span className="text-brass font-semibold">{(result.cartThreshold * 100).toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Test ROC-AUC / AP:</span>
                    <span>0.631 / 0.104</span>
                  </div>
                </div>
              </div>

              {/* Naive Bayes Card */}
              <div
                className={cn(
                  'p-4 rounded-xl border transition-colors',
                  result.nbAboveThreshold
                    ? 'bg-accent-emerald/10 border-accent-emerald/35'
                    : 'bg-surface-subtle border-hairline'
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Categorical Naive Bayes
                  </span>
                  <span
                    className={cn(
                      'text-[10px] font-mono px-2 py-0.5 rounded-full font-bold border',
                      result.nbAboveThreshold
                        ? 'bg-accent-emerald/20 text-accent-emerald border-accent-emerald/30'
                        : 'bg-surface text-text-muted border-hairline'
                    )}
                  >
                    {result.nbAboveThreshold ? 'Above Threshold' : 'Below Threshold'}
                  </span>
                </div>

                <div className="text-3xl font-bold font-mono text-text-primary my-1" data-testid="nb-score-value">
                  {(result.nbProb * 100).toFixed(2)}%
                </div>

                <div className="text-xs text-text-muted font-mono space-y-1 mt-3 pt-2.5 border-t border-hairline/60">
                  <div className="flex justify-between">
                    <span>Validation threshold:</span>
                    <span className="text-brass font-semibold">{(result.nbThreshold * 100).toFixed(2)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Test ROC-AUC / AP:</span>
                    <span>0.623 / 0.108</span>
                  </div>
                </div>
              </div>
            </div>

            {/* ECharts Comparison Bar */}
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-hairline">
              <div
                ref={containerRef}
                style={{ height: 180, width: '100%' }}
                aria-label="Comparison bar chart of CART and Naive Bayes scores versus validation thresholds"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-hairline/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-subtle font-mono">
            <span>Training cohort: 56,722 sessions · Test cohort: 16,927 sessions</span>
            <span>Artifact: predictor.json (7.5 kB)</span>
          </div>
        </SurfaceCard>
      </div>

      {/* Explainability: Engineered Features + CART Decision Path */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Engineered Features */}
        <SurfaceCard variant="default" className="lg:col-span-5">
          <div className="flex items-center gap-2 mb-3">
            <Calculator className="w-4 h-4 text-brass" />
            <h3 className="text-base font-semibold text-text-primary">Engineered Feature Vector</h3>
          </div>
          <p className="text-xs text-text-muted mb-4">
            Exact runtime transformations applied prior to CART traversal and Categorical Naive Bayes lookup.
          </p>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">log1p(price) [CART]:</span>
              <span className="text-brass font-bold">{result.engineered.logPrice.toFixed(6)}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">price_bin [NB]:</span>
              <span className="text-text-primary">
                Bin {result.engineered.priceBin} ({priceBinRanges[result.engineered.priceBin]})
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">hour_bin [NB]:</span>
              <span className="text-text-primary">
                Bin {result.engineered.hourBin} ({hourBinRanges[result.engineered.hourBin]})
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">cart flag / weekend flag:</span>
              <span className="text-text-primary">
                cart={result.engineered.cart}, weekend={result.engineered.weekend}
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">Normalized Category / Brand:</span>
              <span className="text-accent-emerald">
                {result.normalizedCategory} / {result.normalizedBrand}
              </span>
            </div>
          </div>
        </SurfaceCard>

        {/* CART Decision Path */}
        <SurfaceCard variant="default" className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-brass" />
              <h3 className="text-base font-semibold text-text-primary">
                CART Decision Path ({result.cartPath.length} splits)
              </h3>
            </div>
            <span className="text-[11px] font-mono text-accent-emerald flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Leaf Score: {(result.cartProb * 100).toFixed(2)}%
            </span>
          </div>

          <div className="space-y-2.5">
            {result.cartPath.map((step, idx) => (
              <div
                key={step.nodeId}
                className="p-3 rounded-lg bg-surface-subtle border border-hairline/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
              >
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30 font-bold">
                    D{idx + 1} · N{step.nodeId}
                  </span>
                  <span className="text-text-primary font-semibold">{step.featureName}</span>
                  <span className="text-text-muted">
                    ({step.featureValue.toFixed(3)} {step.direction === 'left' ? '≤' : '>'} {step.threshold.toFixed(3)})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  <span
                    className={cn(
                      'px-2 py-0.5 rounded border',
                      step.direction === 'left'
                        ? 'bg-surface text-text-muted border-hairline'
                        : 'bg-brass/10 text-brass border-brass/30'
                    )}
                  >
                    Branch: {step.direction.toUpperCase()}
                  </span>
                  <ArrowRight className="w-3 h-3 text-text-subtle" />
                  <span className="text-text-subtle">Node p={(step.nodeProbability * 100).toFixed(2)}%</span>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>

      {/* Limitations Banner */}
      <NoticeBanner
        type="warning"
        title="Scope & Calibration Limitations"
        message="These are uncalibrated probability estimates derived from October 2019 first-event sessions (1% deterministic hash cohort, 6.68% test purchase prevalence). They describe the entered first-event scenario only and cannot predict an individual customer's future behavior."
        expandableDetails={
          <div className="space-y-1.5">
            <p className="flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-brass" />
              <span>
                Test performance: CART achieved ROC AUC 0.631 and Average Precision 0.104 (threshold 10.96%); Categorical Naive Bayes achieved ROC AUC 0.623 and Average Precision 0.108 (threshold 13.47%).
              </span>
            </p>
            <p>
              Categories and brands outside the top training vocabularies map deterministically to “Other”, matching `dashboard/prediction.py::score()` within 1e-12 floating-point tolerance.
            </p>
          </div>
        }
      />
    </PageTransition>
  );
};
