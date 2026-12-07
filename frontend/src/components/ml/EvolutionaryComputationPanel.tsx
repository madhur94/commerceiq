import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { KpiCard } from '@/components/common/KpiCard';
import { useECharts } from '@/charts/useECharts';
import { evolutionNeuralBundle } from '@/data/completion/evolutionNeural';
import { Dna, GitBranch, Coins, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@/utils/cn';

export const EvolutionaryComputationPanel: React.FC = () => {
  const { gaTrace, gaFeatures, evoTreeTrace, lcsHistory, lcsCreditTrace } = evolutionNeuralBundle;
  const [selectedGeneration, setSelectedGeneration] = useState<number>(gaTrace[gaTrace.length - 1]?.generation ?? 11);

  const selectedGenRow = useMemo(
    () => gaTrace.find((g) => g.generation === selectedGeneration) ?? gaTrace[0],
    [gaTrace, selectedGeneration]
  );

  const gaFitnessOptions = useMemo<echarts.EChartsOption>(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 38, right: 20, bottom: 32, left: 54 },
      xAxis: {
        type: 'category',
        data: gaTrace.map((g) => `Gen ${g.generation}`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        min: 0.075,
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Best Fitness (Valid AP - 0.002·density)',
          type: 'line',
          smooth: 0.2,
          data: gaTrace.map((g) => Number(g.best_fitness.toFixed(5))),
          lineStyle: { width: 2.5, color: '#DBB474' },
          itemStyle: { color: '#DBB474' },
        },
        {
          name: 'Population Mean Fitness',
          type: 'line',
          smooth: 0.2,
          data: gaTrace.map((g) => Number(g.mean_fitness.toFixed(5))),
          lineStyle: { width: 2, color: '#06B6D4', type: 'dashed' },
          itemStyle: { color: '#06B6D4' },
        },
      ],
    }),
    [gaTrace]
  );

  const schemaOptions = useMemo<echarts.EChartsOption>(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 38, right: 20, bottom: 32, left: 45 },
      xAxis: {
        type: 'category',
        data: gaTrace.map((g) => `G${g.generation}`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Observed Instances',
          type: 'bar',
          data: gaTrace.map((g) => g.schema_instances),
          itemStyle: { color: '#8B5CF6', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Expected After Selection',
          type: 'line',
          data: gaTrace.map((g) => Number(g.expected_after_selection.toFixed(3))),
          lineStyle: { width: 2, color: '#10B981' },
          itemStyle: { color: '#10B981' },
        },
        {
          name: 'Holland Lower Bound',
          type: 'line',
          data: gaTrace.map((g) => Number(g.expected_survival_bound.toFixed(3))),
          lineStyle: { width: 2, type: 'dashed', color: '#DBB474' },
          itemStyle: { color: '#DBB474' },
        },
      ],
    }),
    [gaTrace]
  );

  const evoTreeOptions = useMemo<echarts.EChartsOption>(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 38, right: 20, bottom: 32, left: 54 },
      xAxis: {
        type: 'category',
        data: evoTreeTrace.map((r) => `Gen ${r.generation}`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        min: 0.08,
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Validation AP',
          type: 'line',
          data: evoTreeTrace.map((r) => Number(r.validation_ap.toFixed(5))),
          lineStyle: { width: 2.5, color: '#06B6D4' },
          itemStyle: { color: '#06B6D4' },
        },
        {
          name: 'Penalized Fitness (AP - 0.001·depth)',
          type: 'line',
          data: evoTreeTrace.map((r) => Number(r.fitness.toFixed(5))),
          lineStyle: { width: 2, type: 'dashed', color: '#DBB474' },
          itemStyle: { color: '#DBB474' },
        },
      ],
    }),
    [evoTreeTrace]
  );

  const lcsHistoryOptions = useMemo<echarts.EChartsOption>(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { top: 0, textStyle: { color: '#94A3B8', fontSize: 11 } },
      grid: { top: 38, right: 20, bottom: 32, left: 50 },
      xAxis: {
        type: 'category',
        data: lcsHistory.map((r) => `${r.step}`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        min: 0.7,
        max: 1.05,
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Mean Detector Rule Strength (Stage 1)',
          type: 'line',
          showSymbol: false,
          data: lcsHistory.map((r) => Number(r.mean_detector_strength.toFixed(4))),
          lineStyle: { width: 2.5, color: '#8B5CF6' },
          itemStyle: { color: '#8B5CF6' },
        },
        {
          name: 'Mean Action Rule Strength (Stage 2)',
          type: 'line',
          showSymbol: false,
          data: lcsHistory.map((r) => Number(r.mean_action_strength.toFixed(4))),
          lineStyle: { width: 2.5, color: '#10B981' },
          itemStyle: { color: '#10B981' },
        },
      ],
    }),
    [lcsHistory]
  );

  const { containerRef: gaFitnessRef } = useECharts({ options: gaFitnessOptions });
  const { containerRef: schemaRef } = useECharts({ options: schemaOptions });
  const { containerRef: evoTreeRef } = useECharts({ options: evoTreeOptions });
  const { containerRef: lcsHistoryRef } = useECharts({ options: lcsHistoryOptions });

  const selectedFeatureCount = gaFeatures.filter((f) => f.selected).length;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="GA Selected Features"
          value={`${selectedFeatureCount} / ${gaFeatures.length}`}
          icon={Dna}
          contextPill="Best Fitness 0.0965"
          contextVariant="emerald"
          footnote="Gaussian NB Test AP: 0.1007 (vs 0.0978 all features)"
        />
        <KpiCard
          label="Tracked Holland Schema"
          value={gaTrace[0]?.schema.slice(0, 8) + '...'}
          icon={Dna}
          contextPill="Order 4 · Len 3"
          contextVariant="brass"
          footnote="Full 23-bit template: 1001*******************"
        />
        <KpiCard
          label="EVO-Tree Validation AP"
          value={evoTreeTrace[evoTreeTrace.length - 1]?.validation_ap.toFixed(4) ?? '—'}
          icon={GitBranch}
          contextPill="Depth 3 Genome"
          contextVariant="neutral"
          footnote="Test AP 0.0913, ROC-AUC 0.6085 across 10 generations"
        />
        <KpiCard
          label="Bucket Brigade LCS"
          value="18,000 Steps"
          icon={Coins}
          contextPill="2-Stage Credit"
          contextVariant="amber"
          footnote="4 Boolean detectors; Test AP 0.0596 (classroom scale)"
        />
      </div>

      {/* Binary GA Fitness & Schema Theorem */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard variant="default" className="lg:col-span-6 space-y-3">
          <SectionHeading
            title="Binary GA Feature Selection Trajectory"
            subtitle="Population size 18, 12 generations, roulette selection, 1-point crossover (0.8), bit-flip mutation."
          />
          <div ref={gaFitnessRef} style={{ height: 260, width: '100%' }} />
        </SurfaceCard>

        <SurfaceCard variant="default" className="lg:col-span-6 space-y-3">
          <SectionHeading
            title="Schema Theorem Survival Bounds"
            subtitle={`Observed vs expected instances & Holland survival bound for ${gaTrace[0]?.schema}.`}
          />
          <div ref={schemaRef} style={{ height: 260, width: '100%' }} />
        </SurfaceCard>
      </div>

      {/* Selected Feature Chromosome + Generation Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard variant="default" className="lg:col-span-7 space-y-4">
          <SectionHeading
            title={`Selected Feature Chromosome (${selectedFeatureCount} Active Bits)`}
            subtitle="GA-selected feature mask improving Gaussian Naive Bayes test AP from 0.0978 to 0.1007."
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-mono">
            {gaFeatures.map((f, idx) => (
              <div
                key={f.feature}
                className={cn(
                  'p-2.5 rounded-lg border flex items-center justify-between gap-2',
                  f.selected
                    ? 'bg-accent-emerald/10 border-accent-emerald/30 text-text-primary'
                    : 'bg-surface-subtle/60 border-hairline text-text-subtle'
                )}
              >
                <span className="truncate" title={f.feature}>
                  <span className="text-brass mr-1">{idx < 4 ? '*' : ''}{idx}:</span>
                  {f.feature}
                </span>
                {f.selected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-accent-emerald flex-shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-text-subtle flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard variant="elevated" className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-text-primary">Generation Inspector</h3>
            <select
              aria-label="Select GA generation"
              value={selectedGeneration}
              onChange={(e) => setSelectedGeneration(Number(e.target.value))}
              className="px-2.5 py-1 rounded-lg bg-surface-subtle border border-hairline text-xs font-mono text-text-primary"
            >
              {gaTrace.map((g) => (
                <option key={g.generation} value={g.generation}>
                  Generation {g.generation}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">Best / Mean Fitness:</span>
              <span className="text-brass font-bold">
                {selectedGenRow.best_fitness.toFixed(5)} / {selectedGenRow.mean_fitness.toFixed(5)}
              </span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">Active Features in Best:</span>
              <span className="text-text-primary">{selectedGenRow.selected_features} / 23</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">Schema Instances:</span>
              <span className="text-text-primary">{selectedGenRow.schema_instances}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">Expected After Selection:</span>
              <span className="text-accent-emerald">{selectedGenRow.expected_after_selection.toFixed(4)}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded-lg bg-surface-subtle border border-hairline">
              <span className="text-text-muted">Holland Survival Bound:</span>
              <span className="text-brass">{selectedGenRow.expected_survival_bound.toFixed(4)}</span>
            </div>
          </div>
        </SurfaceCard>
      </div>

      {/* EVO-Tree + Bucket Brigade LCS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard variant="default" className="lg:col-span-6 space-y-3">
          <SectionHeading
            title="EVO-Tree Subtree Crossover Evolution"
            subtitle="Entropy-seeded depth-3 tree genomes evolved across 10 generations."
          />
          <div ref={evoTreeRef} style={{ height: 250, width: '100%' }} />
        </SurfaceCard>

        <SurfaceCard variant="default" className="lg:col-span-6 space-y-3">
          <SectionHeading
            title="Bucket Brigade LCS Strength Trajectory"
            subtitle="Pittsburgh-style 2-stage ternary rule credit propagation over 18,000 steps."
          />
          <div ref={lcsHistoryRef} style={{ height: 250, width: '100%' }} />
        </SurfaceCard>
      </div>

      {/* Credit Assignment Trace Table */}
      <SurfaceCard variant="default" className="space-y-3">
        <SectionHeading
          title="Bucket Brigade Credit Assignment Trace (Steps 0–11)"
          subtitle="Step-by-step bids, terminal payoffs (prevalence-weighted), and Stage 1 → Stage 2 strength updates."
        />
        <div className="overflow-x-auto rounded-lg border border-hairline">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
              <tr>
                <th className="py-2 px-3">Step</th>
                <th className="py-2 px-3">Detector (4-bit)</th>
                <th className="py-2 px-3 text-center">Msg</th>
                <th className="py-2 px-3 text-center">Outcome</th>
                <th className="py-2 px-3 text-center">Action</th>
                <th className="py-2 px-3 text-right">Bid 1</th>
                <th className="py-2 px-3 text-right">Bid 2</th>
                <th className="py-2 px-3 text-right">Payoff</th>
                <th className="py-2 px-3 text-right">Strength 1</th>
                <th className="py-2 px-3 text-right">Strength 2</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline/60 text-[11px]">
              {lcsCreditTrace.map((row) => (
                <tr key={row.step} className="hover:bg-surface-subtle/40">
                  <td className="py-2 px-3 font-bold text-brass">{row.step}</td>
                  <td className="py-2 px-3 text-text-primary">{row.detector}</td>
                  <td className="py-2 px-3 text-center">{row.message}</td>
                  <td className="py-2 px-3 text-center">{row.outcome}</td>
                  <td className="py-2 px-3 text-center">{row.action}</td>
                  <td className="py-2 px-3 text-right text-text-muted">{row.first_bid.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-text-muted">{row.second_bid.toFixed(4)}</td>
                  <td className={cn('py-2 px-3 text-right font-bold', row.payoff > 0 ? 'text-accent-emerald' : 'text-text-subtle')}>
                    {row.payoff.toFixed(4)}
                  </td>
                  <td className="py-2 px-3 text-right text-text-primary">{row.first_strength.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-text-primary">{row.second_strength.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>
    </div>
  );
};
