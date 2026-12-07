import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { KpiCard } from '@/components/common/KpiCard';
import { useECharts } from '@/charts/useECharts';
import { classificationBundle } from '@/data/completion/classification';
import { formatInteger } from '@/utils/formatters';
import {
  Award,
  BarChart3,
  CheckCircle2,
  GitBranch,
  AlertTriangle,
  Clock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type LeaderboardMetric = 'average_precision' | 'roc_auc' | 'f1' | 'recall' | 'precision';
type CurveType = 'pr' | 'roc';

export const ClassificationBenchmarkPanel: React.FC = () => {
  const { predictionCohort, classifierMetrics, rocPoints, prPoints, cartRulesText } = classificationBundle;

  const [sortMetric, setSortMetric] = useState<LeaderboardMetric>('average_precision');
  const [selectedModel, setSelectedModel] = useState<string>(classifierMetrics[0]?.model || 'Categorical Naive Bayes (Laplace)');
  const [curveType, setCurveType] = useState<CurveType>('pr');
  const [comparedModels, setComparedModels] = useState<string[]>([
    'Categorical Naive Bayes (Laplace)',
    'MLFF backpropagation',
    'CART',
    'Constant prevalence',
  ]);
  const [showCartRules, setShowCartRules] = useState<boolean>(false);

  const sortedMetrics = useMemo(() => {
    return [...classifierMetrics].sort((a, b) => b[sortMetric] - a[sortMetric]);
  }, [classifierMetrics, sortMetric]);

  const activeModelRow = useMemo(
    () => classifierMetrics.find((m) => m.model === selectedModel) ?? classifierMetrics[0],
    [classifierMetrics, selectedModel]
  );

  const leaderboardOptions = useMemo<echarts.EChartsOption>(() => {
    const ordered = [...sortedMetrics].reverse();
    const labelMap: Record<LeaderboardMetric, string> = {
      average_precision: 'Test Average Precision (PR-AUC)',
      roc_auc: 'Test ROC-AUC',
      f1: 'Test F1 Score',
      recall: 'Test Recall',
      precision: 'Test Precision',
    };

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const item = (params as Array<{ name: string; value: number }>)[0];
          if (!item) return '';
          return `<div class="text-xs font-mono"><strong>${item.name}</strong><br/>${labelMap[sortMetric]}: <strong class="text-amber-300">${item.value.toFixed(4)}</strong></div>`;
        },
      },
      grid: { top: 20, right: 30, bottom: 30, left: 215 },
      xAxis: {
        type: 'value',
        name: labelMap[sortMetric],
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((m) => m.model),
        axisLabel: { color: '#E2E8F0', fontSize: 11 },
      },
      series: [
        {
          type: 'bar',
          barWidth: 16,
          data: ordered.map((m) => ({
            value: Number(m[sortMetric].toFixed(4)),
            itemStyle: {
              color:
                m.model === selectedModel
                  ? '#DBB474'
                  : m.model === 'Constant prevalence'
                  ? '#64748B'
                  : '#06B6D4',
              borderRadius: [0, 4, 4, 0],
            },
          })),
        },
      ],
    };
  }, [sortedMetrics, sortMetric, selectedModel]);

  const curveOptions = useMemo<echarts.EChartsOption>(() => {
    const palette = ['#DBB474', '#06B6D4', '#8B5CF6', '#10B981', '#EC4899', '#F59E0B', '#6366F1'];

    if (curveType === 'roc') {
      return {
        tooltip: { trigger: 'axis' },
        legend: { top: 0, type: 'scroll', textStyle: { color: '#94A3B8', fontSize: 10 } },
        grid: { top: 40, right: 20, bottom: 38, left: 52 },
        xAxis: {
          type: 'value',
          name: 'False Positive Rate',
          min: 0,
          max: 1,
          nameTextStyle: { color: '#94A3B8', fontSize: 10 },
          axisLabel: { color: '#94A3B8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
        },
        yAxis: {
          type: 'value',
          name: 'True Positive Rate',
          min: 0,
          max: 1,
          nameTextStyle: { color: '#94A3B8', fontSize: 10 },
          axisLabel: { color: '#94A3B8', fontSize: 10 },
          splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
        },
        series: [
          ...comparedModels.map((model, idx) => ({
            name: model,
            type: 'line' as const,
            showSymbol: false,
            lineStyle: {
              width: model === 'Constant prevalence' ? 1.5 : 2.5,
              type: (model === 'Constant prevalence' ? 'dashed' : 'solid') as 'dashed' | 'solid',
              color: palette[idx % palette.length],
            },
            itemStyle: { color: palette[idx % palette.length] },
            data: rocPoints.filter((p) => p.model === model).map((p) => [p.fpr, p.tpr]),
          })),
        ],
      };
    }

    return {
      tooltip: { trigger: 'axis' },
      legend: { top: 0, type: 'scroll', textStyle: { color: '#94A3B8', fontSize: 10 } },
      grid: { top: 40, right: 20, bottom: 38, left: 52 },
      xAxis: {
        type: 'value',
        name: 'Recall',
        min: 0,
        max: 1,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      yAxis: {
        type: 'value',
        name: 'Precision',
        min: 0,
        max: 0.4,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: comparedModels.map((model, idx) => ({
        name: model,
        type: 'line' as const,
        showSymbol: false,
        lineStyle: {
          width: model === 'Constant prevalence' ? 1.5 : 2.5,
          type: (model === 'Constant prevalence' ? 'dashed' : 'solid') as 'dashed' | 'solid',
          color: palette[idx % palette.length],
        },
        itemStyle: { color: palette[idx % palette.length] },
        data: prPoints.filter((p) => p.model === model).map((p) => [p.recall, p.precision]),
      })),
    };
  }, [curveType, comparedModels, rocPoints, prPoints]);

  const { containerRef: leaderboardRef } = useECharts({
    options: leaderboardOptions,
    onEvents: useMemo(
      () => ({
        click: (params: unknown) => {
          const p = params as { name?: string };
          if (p?.name) setSelectedModel(p.name);
        },
      }),
      []
    ),
  });

  const { containerRef: curveRef } = useECharts({ options: curveOptions });

  const toggleComparedModel = (model: string) => {
    setComparedModels((prev) =>
      prev.includes(model) ? (prev.length > 1 ? prev.filter((m) => m !== model) : prev) : [...prev, model]
    );
  };

  return (
    <div className="space-y-8">
      {/* Imbalance & Baseline Warning */}
      <NoticeBanner
        type="warning"
        title="6.68% Positive Class Prevalence — Accuracy Alone Is Misleading"
        message="In the held-out test split (16,927 first-event sessions), only 1,130 sessions (6.68%) result in a later same-session purchase. Trivial negative prediction yields 93.32% accuracy with zero recall. Models must be evaluated by Average Precision (PR-AUC vs 0.0668 baseline), ROC-AUC (vs 0.500 baseline), F1, and recall."
      />

      {/* Macro Split KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Top Average Precision"
          value="0.1082"
          icon={Award}
          contextPill="Cat Naive Bayes"
          contextVariant="emerald"
          footnote="1.62× over 0.0668 constant baseline"
        />
        <KpiCard
          label="Top ROC-AUC"
          value="0.6312"
          icon={BarChart3}
          contextPill="CART (depth 6)"
          contextVariant="brass"
          footnote="Test precision 12.59%, F1 0.1790"
        />
        <KpiCard
          label="Test Cohort Prevalence"
          value="6.68%"
          icon={AlertTriangle}
          contextPill="1,130 / 16,927"
          contextVariant="amber"
          footnote="Chronological split: Oct 26 – Oct 31 UTC"
        />
        <KpiCard
          label="Leakage-Free Timeline"
          value="92,521"
          unitLabel="sessions"
          icon={Clock}
          contextPill="65 Cutoff Dropped"
          contextVariant="neutral"
          footnote="Train 56,722 · Valid 18,872 · Test 16,927"
        />
      </div>

      {/* Chronological Split Timeline */}
      <SurfaceCard variant="default">
        <SectionHeading
          title="Chronological Train / Validation / Test Timeline"
          subtitle="Strict non-overlapping event timestamps prevent temporal leakage across session splits."
        />
        <div className="overflow-x-auto rounded-lg border border-hairline">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-3 font-sans">Split</th>
                <th className="py-2.5 px-3 text-right">Sessions</th>
                <th className="py-2.5 px-3 text-right">Later Purchases</th>
                <th className="py-2.5 px-3 text-right">Positive Rate</th>
                <th className="py-2.5 px-3">First Event (UTC)</th>
                <th className="py-2.5 px-3">Last Event (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/60 text-[11px]">
              {predictionCohort.map((row) => (
                <tr key={row.split} className="hover:bg-surface-subtle/40">
                  <td className="py-2.5 px-3 font-sans font-semibold text-text-primary">{row.split}</td>
                  <td className="py-2.5 px-3 text-right text-text-primary">{formatInteger(row.sessions)}</td>
                  <td className="py-2.5 px-3 text-right text-accent-emerald">
                    {row.positives !== null ? formatInteger(row.positives) : 'Excluded'}
                  </td>
                  <td className="py-2.5 px-3 text-right text-brass">
                    {row.positive_rate !== null ? `${(row.positive_rate * 100).toFixed(2)}%` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-text-muted">{row.first_event ?? '—'}</td>
                  <td className="py-2.5 px-3 text-text-muted">{row.last_event ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      {/* Leaderboard Bar + Interactive Confusion Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard variant="default" className="lg:col-span-7 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <SectionHeading
              title="12-Model Performance Leaderboard"
              subtitle="Click any bar to inspect its threshold & confusion matrix."
              className="mb-0"
            />
            <select
              aria-label="Rank metric"
              value={sortMetric}
              onChange={(e) => setSortMetric(e.target.value as LeaderboardMetric)}
              className="px-2.5 py-1.5 rounded-lg bg-surface-subtle border border-hairline text-xs font-mono text-text-primary"
            >
              <option value="average_precision">Average Precision (PR-AUC)</option>
              <option value="roc_auc">ROC-AUC</option>
              <option value="f1">F1 Score</option>
              <option value="recall">Recall</option>
              <option value="precision">Precision</option>
            </select>
          </div>
          <div ref={leaderboardRef} style={{ height: 340, width: '100%' }} />
        </SurfaceCard>

        {/* Confusion Matrix & Threshold Inspector */}
        <SurfaceCard variant="elevated" className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-text-primary">Confusion Matrix Inspector</h3>
            <select
              aria-label="Select classifier for confusion matrix"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="max-w-[210px] px-2.5 py-1.5 rounded-lg bg-surface-subtle border border-hairline text-xs text-text-primary"
            >
              {classifierMetrics.map((m) => (
                <option key={m.model} value={m.model}>
                  {m.model}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 rounded-lg bg-surface-subtle border border-hairline flex items-center justify-between text-xs font-mono">
            <span className="text-text-muted">Validation-Selected Threshold:</span>
            <span className="text-brass font-bold">{(activeModelRow.threshold * 100).toFixed(2)}%</span>
          </div>

          {/* 2x2 Matrix Grid */}
          <div className="grid grid-cols-2 gap-3 text-center font-mono">
            <div className="p-4 rounded-xl bg-accent-emerald/10 border border-accent-emerald/30">
              <span className="text-[10px] uppercase text-text-muted block">True Negative (TN)</span>
              <span className="text-xl font-bold text-accent-emerald">{formatInteger(activeModelRow.tn)}</span>
              <span className="text-[10px] text-text-subtle block mt-0.5">Actual 0 · Pred 0</span>
            </div>
            <div className="p-4 rounded-xl bg-accent-amber/10 border border-accent-amber/30">
              <span className="text-[10px] uppercase text-text-muted block">False Positive (FP)</span>
              <span className="text-xl font-bold text-accent-amber">{formatInteger(activeModelRow.fp)}</span>
              <span className="text-[10px] text-text-subtle block mt-0.5">Actual 0 · Pred 1</span>
            </div>
            <div className="p-4 rounded-xl bg-accent-rose/10 border border-accent-rose/30">
              <span className="text-[10px] uppercase text-text-muted block">False Negative (FN)</span>
              <span className="text-xl font-bold text-accent-rose">{formatInteger(activeModelRow.fn)}</span>
              <span className="text-[10px] text-text-subtle block mt-0.5">Actual 1 · Pred 0</span>
            </div>
            <div className="p-4 rounded-xl bg-brass/15 border border-brass/40">
              <span className="text-[10px] uppercase text-text-muted block">True Positive (TP)</span>
              <span className="text-xl font-bold text-brass">{formatInteger(activeModelRow.tp)}</span>
              <span className="text-[10px] text-text-subtle block mt-0.5">Actual 1 · Pred 1</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded bg-surface-subtle border border-hairline text-center">
              <span className="text-[10px] text-text-subtle block">Precision</span>
              <span className="font-bold text-text-primary">{(activeModelRow.precision * 100).toFixed(2)}%</span>
            </div>
            <div className="p-2.5 rounded bg-surface-subtle border border-hairline text-center">
              <span className="text-[10px] text-text-subtle block">Recall</span>
              <span className="font-bold text-text-primary">{(activeModelRow.recall * 100).toFixed(2)}%</span>
            </div>
            <div className="p-2.5 rounded bg-surface-subtle border border-hairline text-center">
              <span className="text-[10px] text-text-subtle block">F1 Score</span>
              <span className="font-bold text-brass">{activeModelRow.f1.toFixed(4)}</span>
            </div>
          </div>

          <div className="text-[11px] text-text-subtle font-mono flex justify-between pt-2 border-t border-hairline/60">
            <span>Specificity: {(activeModelRow.specificity * 100).toFixed(2)}%</span>
            <span>Fit time: {(activeModelRow.seconds * 1000).toFixed(1)} ms</span>
          </div>
        </SurfaceCard>
      </div>

      {/* ROC & PR Curve Comparison */}
      <SurfaceCard variant="default" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SectionHeading
            title="ROC & Precision-Recall Curves"
            subtitle="Toggle curve type and overlay multiple classifiers against the constant prevalence baseline."
            className="mb-0"
          />
          <div className="inline-flex p-1 rounded-lg bg-surface-subtle border border-hairline">
            {(
              [
                ['pr', 'Precision–Recall'],
                ['roc', 'ROC Curve'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCurveType(key)}
                className={cn(
                  'px-3 py-1 rounded text-xs font-medium transition-colors',
                  curveType === key
                    ? 'bg-brass text-brass-dark font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Multi-select chips */}
        <div className="flex flex-wrap gap-1.5">
          {classifierMetrics.map((m) => {
            const active = comparedModels.includes(m.model);
            return (
              <button
                key={m.model}
                type="button"
                onClick={() => toggleComparedModel(m.model)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors flex items-center gap-1',
                  active
                    ? 'bg-brass/20 text-brass border-brass/40 font-semibold'
                    : 'bg-surface-subtle text-text-muted border-hairline hover:text-text-primary'
                )}
              >
                {active && <CheckCircle2 className="w-3 h-3" />}
                <span>{m.model}</span>
              </button>
            );
          })}
        </div>

        <div ref={curveRef} style={{ height: 320, width: '100%' }} />
      </SurfaceCard>

      {/* Complete 12-Model Metrics Table */}
      <SurfaceCard variant="default" className="space-y-4">
        <SectionHeading
          title="Complete 12-Classifier Evaluation Table"
          subtitle="All metrics evaluated on 16,927 held-out test sessions (1,130 positives) with validation-selected thresholds."
        />
        <div className="overflow-x-auto rounded-lg border border-hairline">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
              <tr>
                <th className="py-2.5 px-3 font-sans">Classifier</th>
                <th className="py-2.5 px-3 text-right">Avg Prec</th>
                <th className="py-2.5 px-3 text-right">ROC AUC</th>
                <th className="py-2.5 px-3 text-right">Precision</th>
                <th className="py-2.5 px-3 text-right">Recall</th>
                <th className="py-2.5 px-3 text-right">F1</th>
                <th className="py-2.5 px-3 text-right">Threshold</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/60 text-[11px]">
              {classifierMetrics.map((m) => (
                <tr
                  key={m.model}
                  onClick={() => setSelectedModel(m.model)}
                  className={cn(
                    'cursor-pointer transition-colors',
                    m.model === selectedModel ? 'bg-brass/15' : 'hover:bg-surface-subtle/40'
                  )}
                >
                  <td className="py-2 px-3 font-sans font-medium text-text-primary">{m.model}</td>
                  <td className="py-2 px-3 text-right text-brass font-bold">{m.average_precision.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-accent-emerald">{m.roc_auc.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-text-primary">{(m.precision * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-right text-text-primary">{(m.recall * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-right text-text-primary">{m.f1.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-text-muted">{(m.threshold * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-right text-text-subtle">{(m.accuracy * 100).toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>

      {/* CART Rules Viewer */}
      <SurfaceCard variant="default">
        <button
          type="button"
          onClick={() => setShowCartRules(!showCartRules)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center gap-2.5">
            <GitBranch className="w-4 h-4 text-brass" />
            <div>
              <h3 className="text-sm font-semibold text-text-primary">Exported CART Decision Tree Rules (Depth 6)</h3>
              <p className="text-xs text-text-muted">Inspect all 163 lines of scikit-learn `export_text` split rules (`cart_rules.txt`).</p>
            </div>
          </div>
          {showCartRules ? <ChevronUp className="w-4 h-4 text-brass" /> : <ChevronDown className="w-4 h-4 text-text-muted" />}
        </button>

        {showCartRules && (
          <pre className="mt-4 p-4 rounded-xl bg-canvas-deep border border-hairline text-[11px] font-mono text-text-primary overflow-x-auto max-h-96 leading-relaxed">
            {cartRulesText}
          </pre>
        )}
      </SurfaceCard>
    </div>
  );
};
