import React from 'react';
import { PageHeader } from '@/components/common/PageHeader';
import { PageTransition } from '@/components/common/PageTransition';
import { KpiCard } from '@/components/common/KpiCard';
import { SurfaceCard } from '@/components/common/SurfaceCard';
import { SectionHeading } from '@/components/common/SectionHeading';
import { NoticeBanner } from '@/components/common/NoticeBanner';
import { StatusIndicator } from '@/components/common/StatusIndicator';
import { CommerceNexusScene } from '@/components/3d/CommerceNexusScene';
import {
  DailyRevenueAreaChart,
  EventFunnelChart,
  CategoryRevenueChart,
  ClusterDonutChart,
} from '@/components/charts';
import {
  DollarSign,
  Activity,
  Users,
  TrendingUp,
  Layers,
  ArrowUpRight,
  Network,
  Binary,
  Calculator,
} from 'lucide-react';
import {
  verifiedMetrics,
  kmeansClusters,
} from '@/data';
import {
  formatInteger,
  formatMonetaryValue,
  formatCompactMonetary,
} from '@/utils/formatters';
import { Link } from 'react-router-dom';

export const OverviewView: React.FC = () => {
  return (
    <PageTransition>
      {/* Page Header */}
      <PageHeader
        title="Executive Command Center"
        category="Commerce Intelligence Suite"
        description="High-velocity behavioral telemetry synthesized from 42,349,874 verified customer events. Grounded in Phase 6/7 PySpark analytics, frequent pattern mining, 12-model classification, and portable CART/Naive Bayes inference."
        badge={<StatusIndicator status="verified" label="Pipeline Grounded" />}
      />

      {/* Macro KPI Cards Grid (4 Columns) - Elevated to top for immediate hierarchy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <KpiCard
          label="Recorded Purchase Value"
          value={formatCompactMonetary(verifiedMetrics.purchase_revenue, false)}
          unitLabel="monetary units"
          icon={DollarSign}
          contextPill="742.8k Orders"
          contextVariant="emerald"
          footnote={`Summed purchase-event value: ${formatMonetaryValue(verifiedMetrics.purchase_revenue, true)}`}
        />

        <KpiCard
          label="Cleaned Event Volume"
          value={formatInteger(verifiedMetrics.cleaned_records)}
          icon={Activity}
          contextPill="0 Exact Dups"
          contextVariant="brass"
          footnote="Filtered 98,890 rows; full 16-col Phase 6 audit verified 0 extra rows"
        />

        <KpiCard
          label="Analyzed Customers"
          value={formatInteger(verifiedMetrics.users)}
          icon={Users}
          contextPill="8.29% High Activity"
          contextVariant="brass"
          footnote="3,021,435 users in user-level feature aggregation"
        />

        <KpiCard
          label="Recorded Sessions"
          value={formatInteger(verifiedMetrics.sessions)}
          icon={TrendingUp}
          contextPill="2.16% Purchase Ratio"
          contextVariant="neutral"
          footnote="Mean 3.06 sessions per analyzed user"
        />
      </div>

      {/* Command Center: 3D Commerce Nexus Spatial Anchor & Daily Revenue Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* 3D Hardware-Accelerated Commerce Nexus Spatial Anchor */}
        <SurfaceCard
          variant="elevated"
          className="lg:col-span-5 flex flex-col justify-between p-5 border-hairline bg-surface-subtle/50 relative overflow-hidden"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-brass" />
                <span>Commerce Nexus · 3D Spatial Telemetry</span>
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30">
                Interactive 3D
              </span>
            </div>

            {/* Three.js WebGL Spatial Canvas (Protected internals unchanged) */}
            <div className="rounded-xl bg-canvas-deep/80 border border-hairline relative overflow-hidden">
              <CommerceNexusScene />
            </div>
          </div>

          <div className="text-[11px] text-text-subtle leading-relaxed border-t border-hairline/60 pt-3 mt-3 flex items-center justify-between font-mono">
            <span>≤3 Draw Calls · 42.3M Events</span>
            <Link
              to="/sales-intelligence"
              className="inline-flex items-center gap-1 text-xs font-medium text-brass hover:text-brass-hover transition-colors"
            >
              <span>Sales Dynamics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </SurfaceCard>

        {/* Daily Revenue Trajectory Interactive Area Chart */}
        <SurfaceCard
          variant="default"
          className="lg:col-span-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <SectionHeading
                title="Daily Purchase Revenue Trajectory"
                subtitle="Day-by-day progression from October 1 to November 1, 2019 (UTC)."
                className="mb-0"
              />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30 flex-shrink-0">
                Interactive ECharts
              </span>
            </div>

            {/* Key stats summary bar */}
            <div className="grid grid-cols-3 gap-3 my-3 p-2.5 rounded-lg bg-surface-subtle border border-hairline/60 text-xs">
              <div>
                <span className="text-text-subtle block text-[11px]">Peak Day (Oct 16)</span>
                <span className="font-mono font-semibold text-text-primary">9.81M units</span>
              </div>
              <div>
                <span className="text-text-subtle block text-[11px]">Peak Purchases</span>
                <span className="font-mono font-semibold text-text-primary">31,438 orders</span>
              </div>
              <div>
                <span className="text-text-subtle block text-[11px]">Nov 1 Boundary</span>
                <span className="font-mono font-semibold text-accent-amber">Partial Day (1.49k)</span>
              </div>
            </div>

            {/* Active ECharts Area Canvas (Protected internals unchanged) */}
            <DailyRevenueAreaChart height={280} />
          </div>

          <div className="mt-4 pt-3 border-t border-hairline/60 text-[11px] text-text-subtle flex items-center justify-between">
            <span>Source: daily_purchase_summary.csv (32 daily intervals)</span>
            <span className="font-mono text-brass">Hover data points for full breakdown</span>
          </div>
        </SurfaceCard>
      </div>

      {/* Behavioral Flow & Category Distribution Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
        {/* Event-Count Funnel Structure (Strict Semantic Integrity) */}
        <SurfaceCard
          variant="default"
          className="lg:col-span-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <SectionHeading
                title="Event-Count Funnel Ratios"
                subtitle="Stage distribution across recorded behavior event types."
                className="mb-0"
              />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30 flex-shrink-0">
                Event Ratios
              </span>
            </div>

            {/* Active ECharts Funnel Component (Protected internals unchanged) */}
            <EventFunnelChart height={220} />
          </div>

          <div className="mt-4 pt-3 border-t border-hairline/60 text-[11px] text-text-subtle flex items-center justify-between">
            <span>Stage baseline: 40.71M views</span>
            <span className="font-mono text-accent-emerald">82.69% cart-to-order ratio</span>
          </div>
        </SurfaceCard>

        {/* Category Revenue Leaders with Interactive Bar Chart */}
        <SurfaceCard variant="default" className="lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <SectionHeading
                title="Top Categories by Recorded Value"
                subtitle="Electronics accounts for 76.74% of all platform purchase-event value."
                className="mb-0"
              />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30">
                14 Total
              </span>
            </div>

            {/* ECharts Horizontal Category Bar Chart (Protected internals unchanged) */}
            <div className="mt-2">
              <CategoryRevenueChart height={240} limit={6} />
            </div>
          </div>

          <Link
            to="/data-explorer"
            className="mt-4 pt-3 border-t border-hairline/60 flex items-center justify-between text-xs text-brass hover:text-brass-hover font-medium transition-colors"
          >
            <span>Explore all 14 categories in Data Explorer</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </SurfaceCard>
      </div>

      {/* Customer Behavioral Segmentation Preview Row */}
      <div className="mb-8">
        <SurfaceCard variant="default" className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <SectionHeading
                title="Customer Segmentation Snapshot (K=2 Model)"
                subtitle="Sensitivity experiment evaluating 3,021,434 users (Silhouette: 0.81115)."
                className="mb-0"
              />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30">
                K-Means
              </span>
            </div>

            {/* Visual Donut Chart and Cluster Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 mt-4">
              <div className="sm:col-span-5 lg:col-span-4 flex items-center justify-center">
                <ClusterDonutChart height={240} />
              </div>

              <div className="sm:col-span-7 lg:col-span-8 flex flex-col justify-center space-y-4">
                {/* Cluster 0 Card */}
                <div className="p-4 rounded-xl bg-surface-subtle border border-hairline hover:border-brass/30 transition-colors">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-brass uppercase tracking-wide">Cluster 0 · High-Activity Core</span>
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-brass/20 text-brass border border-brass/30">
                      8.29%
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-text-primary">High-Frequency Multi-Session Buyers</div>
                  <div className="text-xs font-mono text-text-muted mt-1.5 flex flex-wrap gap-4">
                    <span>Users: {formatInteger(kmeansClusters.clusters[0].user_count)}</span>
                    <span>Avg Revenue: {formatMonetaryValue(kmeansClusters.clusters[0].average_revenue, true)}</span>
                  </div>
                </div>

                {/* Cluster 1 Card */}
                <div className="p-4 rounded-xl bg-surface-subtle border border-hairline hover:border-hairline/80 transition-colors">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-text-muted uppercase tracking-wide">Cluster 1 · Casual Browsers</span>
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-surface-elevated text-text-muted border border-hairline">
                      91.71%
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-text-primary">Low-Frequency Exploratory Visitors</div>
                  <div className="text-xs font-mono text-text-muted mt-1.5 flex flex-wrap gap-4">
                    <span>Users: {formatInteger(kmeansClusters.clusters[1].user_count)}</span>
                    <span>Avg Revenue: {formatMonetaryValue(kmeansClusters.clusters[1].average_revenue, true)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Link
            to="/customer-intelligence"
            className="mt-6 pt-3 border-t border-hairline/60 flex items-center justify-between text-xs text-brass hover:text-brass-hover font-medium transition-colors"
          >
            <span>Inspect full cluster profiles, sample linkages & DBSCAN</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </SurfaceCard>
      </div>

      {/* Extended ASBD Syllabus Modules Quick Access */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
        <Link to="/pattern-mining" className="block group">
          <SurfaceCard variant="subtle" className="h-full flex flex-col justify-between group-hover:border-brass/40">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Network className="w-5 h-5 text-brass" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30">
                  483,608 Baskets
                </span>
              </div>
              <h3 className="text-sm font-bold text-text-primary group-hover:text-brass transition-colors">
                Pattern Mining & MinHash/LSH
              </h3>
              <p className="text-xs text-text-muted mt-1 leading-relaxed">
                7 exact frequent itemset algorithms, A-Close, Pincer-Search, rule metrics, and banded LSH.
              </p>
            </div>
            <span className="text-xs font-mono text-brass mt-4 inline-flex items-center gap-1">
              Open Pattern Mining <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </SurfaceCard>
        </Link>

        <Link to="/ml-insights?tab=classification" className="block group">
          <SurfaceCard variant="subtle" className="h-full flex flex-col justify-between group-hover:border-brass/40">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Binary className="w-5 h-5 text-brass" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brass/15 text-brass border border-brass/30">
                  12 Classifiers
                </span>
              </div>
              <h3 className="text-sm font-bold text-text-primary group-hover:text-brass transition-colors">
                Classification, GA & Neural Suite
              </h3>
              <p className="text-xs text-text-muted mt-1 leading-relaxed">
                ROC/PR curves, Binary GA schema survival, Bucket Brigade LCS, and 23→16→1 MLFF pruning.
              </p>
            </div>
            <span className="text-xs font-mono text-brass mt-4 inline-flex items-center gap-1">
              Open ML Insights <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </SurfaceCard>
        </Link>

        <Link to="/purchase-predictor" className="block group">
          <SurfaceCard variant="subtle" className="h-full flex flex-col justify-between group-hover:border-brass/40">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Calculator className="w-5 h-5 text-brass" />
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-accent-emerald/15 text-accent-emerald border border-accent-emerald/30">
                  1e-12 Parity
                </span>
              </div>
              <h3 className="text-sm font-bold text-text-primary group-hover:text-brass transition-colors">
                Client-Side Purchase Predictor
              </h3>
              <p className="text-xs text-text-muted mt-1 leading-relaxed">
                Real-time CART and Categorical Naive Bayes inference directly in the browser via predictor.json.
              </p>
            </div>
            <span className="text-xs font-mono text-brass mt-4 inline-flex items-center gap-1">
              Launch Predictor <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </SurfaceCard>
        </Link>
      </div>

      {/* Methodological Transparency Note */}
      <NoticeBanner
        type="info"
        title="Analytical Boundaries & Multi-Cohort Grounding"
        message="CommerceIQ unifies verified full-corpus PySpark analytics (42,349,874 events; 3,021,435 users) with reproducible ASBD syllabus modules: 483,608 known-category purchase sessions for pattern mining, 92,521 chronologically split first-event sessions for supervised/evolutionary/neural evaluation, and 2,500 sampled users for hierarchical/DBSCAN clustering."
      />
    </PageTransition>
  );
};
