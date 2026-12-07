import React, { lazy, Suspense, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { LoadingState } from '@/components/common/LoadingState';
import { PcaVarianceChart } from '@/components/charts';
import { CheckCircle, BarChart3, Sliders, Binary, Award, Dna, Brain } from 'lucide-react';
import { pcaVariance, kmeansClusters, verifiedMetrics } from '@/data';
import { cn } from '@/utils/cn';

const ClassificationBenchmarkPanel = lazy(() =>
  import('@/components/ml/ClassificationBenchmarkPanel').then((m) => ({
    default: m.ClassificationBenchmarkPanel,
  }))
);
const EvolutionaryComputationPanel = lazy(() =>
  import('@/components/ml/EvolutionaryComputationPanel').then((m) => ({
    default: m.EvolutionaryComputationPanel,
  }))
);
const NeuralNetworksPanel = lazy(() =>
  import('@/components/ml/NeuralNetworksPanel').then((m) => ({
    default: m.NeuralNetworksPanel,
  }))
);

type MlTab = 'unsupervised' | 'classification' | 'evolution' | 'neural';

export const MLInsightsView: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as MlTab | null) || 'unsupervised';
  const [activeTab, setActiveTab] = useState<MlTab>(
    ['unsupervised', 'classification', 'evolution', 'neural'].includes(initialTab)
      ? initialTab
      : 'unsupervised'
  );

  const selectTab = (tab: MlTab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'unsupervised' ? {} : { tab });
  };

  return (
    <PageTransition>
      <PageHeader
        title="Machine Learning, Classification & Bio-Inspired Models"
        category="Data Science & ML"
        description="Full analytical suite: 7-component PCA (95.967% variance), full-population K-Means (K=2), 12-classifier chronological purchase benchmark, Genetic Algorithms / EVO-Tree / Bucket Brigade LCS, and 23→16→1 MLFF pruning."
      />

      {/* 4-Domain Navigation Tabs */}
      <div
        className="flex flex-wrap items-center gap-2 mb-6 border-b border-hairline/80 pb-3"
        role="tablist"
        aria-label="ML Insights Sections"
      >
        {(
          [
            { id: 'unsupervised', label: '1. Unsupervised Foundations', icon: Binary },
            { id: 'classification', label: '2. Classification & Evaluation (12 Models)', icon: Award },
            { id: 'evolution', label: '3. Evolutionary Computation', icon: Dna },
            { id: 'neural', label: '4. Neural Networks & Pruning', icon: Brain },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => selectTab(id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap',
              activeTab === id
                ? 'bg-brass/20 text-brass border border-brass/40 shadow-sm font-bold'
                : 'text-text-muted hover:text-text-primary hover:bg-surface-subtle'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: UNSUPERVISED FOUNDATIONS (Preserved Baseline) */}
      {activeTab === 'unsupervised' && (
        <>
          <SurfaceCard variant="default" className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
              <SectionHeading
                title="Principal Component Analysis (PCA) Variance Structure"
                subtitle="Numeric user features were standardized before PCA. Seven principal components explain 95.967% of total variance."
                className="mb-0"
              />
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-accent-emerald/20 text-accent-emerald border border-accent-emerald/30 self-start sm:self-auto flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>95.97% Retained (PC7)</span>
              </span>
            </div>

            <div className="my-4 p-2 rounded-xl bg-surface-subtle/50 border border-hairline">
              <PcaVarianceChart height={300} />
            </div>

            <div className="overflow-x-auto rounded-xl border border-hairline mt-4">
              <table className="w-full text-left text-sm font-sans">
                <thead className="bg-surface-subtle text-text-muted text-xs uppercase tracking-wider font-semibold border-b border-hairline">
                  <tr>
                    <th className="py-3 px-4">Component</th>
                    <th className="py-3 px-4 text-right">Explained Variance (%)</th>
                    <th className="py-3 px-4 text-right">Cumulative Variance (%)</th>
                    <th className="py-3 px-4">Primary Behavioral Interpretation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline/60">
                  {pcaVariance.map((p) => (
                    <tr key={p.component} className="hover:bg-surface-elevated/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-xs text-brass">{p.component}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-text-primary">
                        {p.explained_variance_percent.toFixed(4)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-brass font-semibold">
                        {p.cumulative_variance_percent.toFixed(4)}%
                      </td>
                      <td className="py-3 px-4 text-xs text-text-muted">{p.primary_interpretation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-hairline/60 text-xs text-text-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Dimensionality reduction target: retaining ≥95% variance with minimal orthogonal dimensions. Interpretations reflect mathematical feature loadings, not causal psychological intent.
              </span>
              <span className="font-mono text-brass whitespace-nowrap">7 of 11 user features retained</span>
            </div>
          </SurfaceCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <SurfaceCard variant="default" className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Sliders className="w-4 h-4 text-brass" />
                  <SectionHeading
                    title="Feature Normalization: Skewness Reduction"
                    subtitle="Impact of log-transformation on price distribution."
                    className="mb-0"
                  />
                </div>

                <div className="p-4 rounded-xl bg-surface-subtle border border-hairline my-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-muted">Raw Price Skewness:</span>
                    <span className="font-mono text-accent-amber font-bold">+2.53991 (Strongly Right-Skewed)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-text-muted">Post log1p(price) Skewness:</span>
                    <span className="font-mono text-accent-emerald font-bold">−0.26836 (Near-Normal Distribution)</span>
                  </div>
                </div>

                <p className="text-xs text-text-muted leading-relaxed">
                  Logarithmic scaling successfully stabilized extreme right-tail price outliers, reducing skewness by over 2.8 units and preparing data for distance-based clustering algorithms.
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-hairline/60 text-[11px] text-text-subtle">
                Baseline mean price: {verifiedMetrics.price_mean.toFixed(2)} units · Median: {verifiedMetrics.price_median_purchase.toFixed(2)} units
              </div>
            </SurfaceCard>

            <SurfaceCard variant="default" className="flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-4 h-4 text-brass" />
                  <SectionHeading
                    title="K-Means Silhouette Score Evaluation"
                    subtitle="Comparison across sensitivity and baseline clustering trials."
                    className="mb-0"
                  />
                </div>

                <div className="space-y-2.5 mt-4">
                  {kmeansClusters.sensitivity_experiments.slice(0, 4).map((exp) => (
                    <div
                      key={exp.experiment_name}
                      className="flex items-center justify-between p-3 rounded-lg bg-surface-subtle border border-hairline/60 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        {exp.is_selected && <CheckCircle className="w-4 h-4 text-accent-emerald flex-shrink-0" />}
                        <span className="font-medium text-text-primary">{exp.experiment_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-brass">{exp.silhouette_score.toFixed(5)}</span>
                        {exp.is_selected && (
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-accent-emerald/20 text-accent-emerald">
                            Selected
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-hairline/60 text-[11px] text-text-subtle">
                Selected K=2 model excludes 1 extreme browsing user (7,429 views, 0 purchases).
              </div>
            </SurfaceCard>
          </div>

          <NoticeBanner
            type="info"
            title="Cohort Separation Across ML Modules"
            message="This Unsupervised Foundations tab summarizes full-population PCA (3,021,435 users) and K-Means (3,021,434 users). Supervised classification, evolutionary selection, and MLFF neural experiments in tabs 2–4 evaluate the 92,521 chronologically split first-event sessions (1% hash cohort)."
          />
        </>
      )}

      {/* TAB 2: CLASSIFICATION & EVALUATION */}
      {activeTab === 'classification' && (
        <Suspense fallback={<LoadingState message="Loading 12-classifier benchmark & ROC/PR curves..." />}>
          <ClassificationBenchmarkPanel />
        </Suspense>
      )}

      {/* TAB 3: EVOLUTIONARY COMPUTATION */}
      {activeTab === 'evolution' && (
        <Suspense fallback={<LoadingState message="Loading GA, EVO-Tree, and Bucket Brigade LCS traces..." />}>
          <EvolutionaryComputationPanel />
        </Suspense>
      )}

      {/* TAB 4: NEURAL NETWORKS */}
      {activeTab === 'neural' && (
        <Suspense fallback={<LoadingState message="Loading MLFF backpropagation, pruning, and logic gates..." />}>
          <NeuralNetworksPanel />
        </Suspense>
      )}
    </PageTransition>
  );
};
