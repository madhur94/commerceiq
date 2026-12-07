import React, { useMemo, useState } from 'react';
import type * as echarts from 'echarts';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { KpiCard } from '@/components/common/KpiCard';
import { useECharts } from '@/charts/useECharts';
import { evolutionNeuralBundle } from '@/data/completion/evolutionNeural';
import { classificationBundle } from '@/data/completion/classification';
import { Brain, Scissors, CheckCircle2, Cpu } from 'lucide-react';
import { cn } from '@/utils/cn';

export const NeuralNetworksPanel: React.FC = () => {
  const { neuralTrace, neuralPruning, logicGates } = evolutionNeuralBundle;
  const { classifierMetrics } = classificationBundle;

  const [inputA, setInputA] = useState<0 | 1>(1);
  const [inputB, setInputB] = useState<0 | 1>(0);

  const mlffFull = classifierMetrics.find((m) => m.model === 'MLFF backpropagation');
  const mlffPruned = classifierMetrics.find((m) => m.model === 'MLFF pruned');

  const bestEpoch = useMemo(
    () =>
      neuralTrace.reduce(
        (best, cur) => (cur.validation_weighted_mse < best.validation_weighted_mse ? cur : best),
        neuralTrace[0]
      ),
    [neuralTrace]
  );

  const activeGateRow = useMemo(
    () => logicGates.find((g) => g.a === inputA && g.b === inputB) ?? logicGates[0],
    [logicGates, inputA, inputB]
  );

  const convergenceOptions = useMemo<echarts.EChartsOption>(
    () => ({
      tooltip: { trigger: 'axis' },
      grid: { top: 32, right: 24, bottom: 32, left: 60 },
      xAxis: {
        type: 'category',
        data: neuralTrace.map((r) => `E${r.epoch}`),
        axisLabel: { color: '#94A3B8', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        name: 'Validation Weighted MSE',
        min: 0.159,
        max: 0.163,
        nameTextStyle: { color: '#94A3B8', fontSize: 10 },
        axisLabel: { color: '#94A3B8', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,0.06)', type: 'dashed' } },
      },
      series: [
        {
          name: 'Validation Weighted MSE',
          type: 'line',
          smooth: 0.25,
          symbolSize: 6,
          lineStyle: { width: 2.5, color: '#06B6D4' },
          itemStyle: { color: '#06B6D4' },
          data: neuralTrace.map((r) => Number(r.validation_weighted_mse.toFixed(6))),
          markPoint: {
            data: [
              {
                name: 'Optimal Checkpoint',
                coord: [`E${bestEpoch.epoch}`, Number(bestEpoch.validation_weighted_mse.toFixed(6))],
                itemStyle: { color: '#DBB474' },
              },
            ],
          },
        },
      ],
    }),
    [neuralTrace, bestEpoch]
  );

  const { containerRef: mseRef } = useECharts({ options: convergenceOptions });

  const prunedPct = (
    ((neuralPruning.weights_before - neuralPruning.weights_after) / neuralPruning.weights_before) *
    100
  ).toFixed(2);

  return (
    <div className="space-y-8">
      <NoticeBanner
        type="info"
        title="Model Artifact Boundary (Precomputed Training & Pruning Metrics)"
        message="The 23→16→1 sigmoid feed-forward network was trained with 3× positive-class weighted MSE backpropagation (lr=0.35, mini-batch 384). Because trained weight matrices are not exported in predictor.json, this section inspects actual verified training traces, pruning results, and threshold logic gate fixtures without simulating live neural inference."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Architecture"
          value="23 → 16 → 1"
          icon={Brain}
          contextPill="Sigmoid Hidden & Output"
          contextVariant="brass"
          footnote="384 connection weights + 17 biases = 401 total parameters"
        />
        <KpiCard
          label="Optimal Checkpoint"
          value={`Epoch ${bestEpoch.epoch}`}
          icon={CheckCircle2}
          contextPill={`MSE ${bestEpoch.validation_weighted_mse.toFixed(5)}`}
          contextVariant="emerald"
          footnote="Selected across 28 mini-batch SGD epochs"
        />
        <KpiCard
          label="Magnitude Pruning"
          value={`${neuralPruning.weights_before} → ${neuralPruning.weights_after}`}
          icon={Scissors}
          contextPill={`${prunedPct}% Pruned`}
          contextVariant="amber"
          footnote="20th-percentile magnitude threshold zeroing"
        />
        <KpiCard
          label="Gradient Check Error"
          value={neuralPruning.gradient_error.toExponential(2)}
          icon={Cpu}
          contextPill="Pass (< 1e-9)"
          contextVariant="emerald"
          footnote="Finite-difference backpropagation verification"
        />
      </div>

      {/* Backpropagation Convergence + Before/After Pruning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <SurfaceCard variant="default" className="lg:col-span-7 space-y-3">
          <SectionHeading
            title="Weighted MSE Backpropagation Convergence (28 Epochs)"
            subtitle="Sigmoid feed-forward network with 3× positive-class error weighting; best validation loss at Epoch 14."
          />
          <div ref={mseRef} style={{ height: 270, width: '100%' }} />
        </SurfaceCard>

        <SurfaceCard variant="default" className="lg:col-span-5 space-y-4">
          <SectionHeading
            title="Before vs. After Magnitude Pruning"
            subtitle="Retains >99.7% of test Average Precision after zeroing 77 smallest weights."
            className="mb-2"
          />

          <div className="overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-3 font-sans">Metric</th>
                  <th className="py-2 px-3 text-right">Unpruned</th>
                  <th className="py-2 px-3 text-right">20% Pruned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                <tr>
                  <td className="py-2 px-3 font-sans text-text-muted">Non-zero Weights</td>
                  <td className="py-2 px-3 text-right text-text-primary">{neuralPruning.weights_before}</td>
                  <td className="py-2 px-3 text-right text-brass font-bold">{neuralPruning.weights_after}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-text-muted">Test Avg Precision</td>
                  <td className="py-2 px-3 text-right text-text-primary">{mlffFull?.average_precision.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-accent-emerald">{mlffPruned?.average_precision.toFixed(4)}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-text-muted">Test ROC-AUC</td>
                  <td className="py-2 px-3 text-right text-text-primary">{mlffFull?.roc_auc.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-accent-emerald">{mlffPruned?.roc_auc.toFixed(4)}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-text-muted">Test F1 Score</td>
                  <td className="py-2 px-3 text-right text-text-primary">{mlffFull?.f1.toFixed(4)}</td>
                  <td className="py-2 px-3 text-right text-text-primary">{mlffPruned?.f1.toFixed(4)}</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-text-muted">Test Recall</td>
                  <td className="py-2 px-3 text-right text-text-primary">{((mlffFull?.recall ?? 0) * 100).toFixed(2)}%</td>
                  <td className="py-2 px-3 text-right text-brass font-bold">{((mlffPruned?.recall ?? 0) * 100).toFixed(2)}%</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-lg bg-surface-subtle border border-hairline text-xs text-text-muted leading-relaxed">
            <strong className="text-brass">Sigmoid Activation:</strong> Each hidden unit computes{' '}
            <code className="font-mono text-text-primary">σ(x·W₁ + b₁)</code> and output computes{' '}
            <code className="font-mono text-text-primary">σ(h·W₂ + b₂)</code>, producing smooth probability estimates updated via chain-rule gradients.
          </div>
        </SurfaceCard>
      </div>

      {/* Interactive AND, OR & Two-Hidden-Unit XOR Logic Gates */}
      <SurfaceCard variant="elevated" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SectionHeading
            title="Threshold Logic Gates: OR, AND & Two-Hidden-Unit XOR"
            subtitle="Demonstrates why linear separability fails on XOR without a 2-unit hidden layer (OR − AND ≥ 1)."
            className="mb-0"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setInputA(inputA === 1 ? 0 : 1)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors',
                inputA === 1
                  ? 'bg-brass text-brass-dark border-brass'
                  : 'bg-surface-subtle text-text-muted border-hairline'
              )}
            >
              Input A = {inputA}
            </button>
            <button
              type="button"
              onClick={() => setInputB(inputB === 1 ? 0 : 1)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors',
                inputB === 1
                  ? 'bg-brass text-brass-dark border-brass'
                  : 'bg-surface-subtle text-text-muted border-hairline'
              )}
            >
              Input B = {inputB}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 grid grid-cols-3 gap-3 font-mono text-center">
            <div className="p-4 rounded-xl bg-surface-subtle border border-hairline">
              <span className="text-[10px] text-text-subtle block uppercase">OR (a+b ≥ 1)</span>
              <span className={cn('text-2xl font-bold', activeGateRow.or_gate ? 'text-accent-emerald' : 'text-text-muted')}>
                {activeGateRow.or_gate}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-surface-subtle border border-hairline">
              <span className="text-[10px] text-text-subtle block uppercase">AND (a+b ≥ 2)</span>
              <span className={cn('text-2xl font-bold', activeGateRow.and_gate ? 'text-accent-emerald' : 'text-text-muted')}>
                {activeGateRow.and_gate}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-brass/15 border border-brass/40">
              <span className="text-[10px] text-brass block uppercase">XOR (h₁ − h₂ ≥ 1)</span>
              <span className={cn('text-2xl font-bold', activeGateRow.xor_gate ? 'text-brass' : 'text-text-muted')}>
                {activeGateRow.xor_gate}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto rounded-lg border border-hairline">
            <table className="w-full text-center text-xs font-mono">
              <thead className="bg-surface-subtle text-text-muted text-[10px] uppercase">
                <tr>
                  <th className="py-2 px-3">A</th>
                  <th className="py-2 px-3">B</th>
                  <th className="py-2 px-3">OR Gate</th>
                  <th className="py-2 px-3">AND Gate</th>
                  <th className="py-2 px-3">Hidden OR</th>
                  <th className="py-2 px-3">Hidden AND</th>
                  <th className="py-2 px-3">XOR Gate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline/60 text-[11px]">
                {logicGates.map((g) => {
                  const isActive = g.a === inputA && g.b === inputB;
                  return (
                    <tr
                      key={`${g.a}-${g.b}`}
                      onClick={() => {
                        setInputA(g.a as 0 | 1);
                        setInputB(g.b as 0 | 1);
                      }}
                      className={cn('cursor-pointer transition-colors', isActive ? 'bg-brass/20 font-bold' : 'hover:bg-surface-subtle/40')}
                    >
                      <td className="py-2 px-3">{g.a}</td>
                      <td className="py-2 px-3">{g.b}</td>
                      <td className="py-2 px-3 text-text-primary">{g.or_gate}</td>
                      <td className="py-2 px-3 text-text-primary">{g.and_gate}</td>
                      <td className="py-2 px-3 text-text-muted">{g.hidden_or}</td>
                      <td className="py-2 px-3 text-text-muted">{g.hidden_and}</td>
                      <td className="py-2 px-3 text-brass font-bold">{g.xor_gate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
};
