# CommerceIQ — ASBD E-Commerce Big Data Analytics & Predictive Suite

**CommerceIQ** is a static Single Page Application (SPA) unifying large-scale PySpark/HDFS behavioral telemetry (42,349,874 verified October 2019 events) with the full Advanced Big Data Analytics (ASBD) syllabus algorithms, visualizations, and client-side purchase prediction.

---

## Application Pages (8 Routes)

1. **Overview (`/`)** — Executive Command Center featuring macro KPIs, the Three.js WebGL `CommerceNexusScene`, 32-day revenue trajectory, event-count funnel ratios, top categories, K=2 segmentation snapshot, and quick navigation to advanced modules.
2. **Sales Intelligence (`/sales-intelligence`)** — Connected Exploration across daily revenue (with the Nov 1 UTC partial-day boundary), 7-hour temporal decoupling (21:00 UTC activity peak vs 14:00 UTC revenue peak), weekday dynamics, price brackets, and brand Pareto concentration.
3. **Customer Intelligence (`/customer-intelligence`)** — Full-population `K=2` segmentation (`3,021,434` users, Silhouette `0.81115`, excluding 1 extreme outlier) with the Three.js `CustomerConstellationScene`, 2D radar, PCA stepper, K-Means sensitivity trials, plus **Section H** (bounded `2,500`-user sample comparing Sample K-Means, Agglomerative single/complete/average linkages, Divisive bisecting K-Means, DBSCAN 12-run sensitivity, truncated dendrograms + SciPy PNG, linkage lifetimes, and 8 distance/similarity metrics + sandbox).
4. **Data Explorer (`/data-explorer`)** — Searchable, sortable merchandising catalog covering 1,985 brands, 14 categories, and top product leaderboards with formula-safe CSV export.
5. **ML Insights (`/ml-insights`)** — Four cohesive analytical tabs:
   - *Unsupervised Foundations*: 7-component PCA (`95.967%` variance), `log1p(price)` skewness reduction, K-Means silhouette comparison.
   - *Classification & Evaluation*: Chronological Train/Validation/Test benchmark (`92,521` sessions, `6.68%` test prevalence) across all 12 classifiers (`Constant prevalence`, `ID3`, `C4.5-style`, `SLIQ-style`, `CART`, `Categorical NB`, `Gaussian NB`, `GA-selected GNB`, `EVO-Tree`, `Bucket Brigade LCS`, `MLFF backprop`, `MLFF pruned`), ROC/PR curve overlay, 2×2 confusion matrices, and exported CART rules.
   - *Evolutionary Computation*: Binary GA feature selection (`14/23` features), Holland Schema survival bounds (`1001*...`), EVO-Tree trace, and 18,000-step Bucket Brigade LCS credit assignment.
   - *Neural Networks & Pruning*: `23→16→1` sigmoid MLFF weighted MSE convergence (`Epoch 14` optimal), 20% magnitude pruning (`384→307` weights), finite-difference gradient check (`2.005e-12`), and interactive AND, OR, and two-hidden-unit XOR logic gates.
6. **Pattern Mining (`/pattern-mining`)** — Exact parity benchmark across 7 frequent pattern miners (`Apriori`, `FP-Growth`, `DIC`, `DHP`, `Transaction reduction`, `Eclat`, `Partitioning`), `A-Close` & `Pincer-Search` condensed itemsets (`Frequent`/`Closed`/`Maximal`), Support×Confidence heatmap, association rules explorer (`support`, `confidence`, `lift`, `leverage`, `conviction`), category network graph, 96-permutation `MinHash` / 24×4 banded `LSH` similarity, and an isolated tab for the archived `results/association_mining/` run.
7. **Purchase Predictor (`/purchase-predictor`)** — Pure TypeScript client-side scoring engine (`predictor.json`, `1e-12` parity with Python `dashboard/prediction.py::score()`) estimating whether a first observed `view` or `cart` event leads to a later purchase in the same session, complete with validation-selected thresholds, out-of-range price warnings, `"Other"` fallback, engineered feature vector readout, and live CART decision path traversal.
8. **Data Pipeline (`/data-pipeline`)** — End-to-end Spark/HDFS pipeline flow, cleaning audit (`98,890` net filtered rows), full-corpus Phase 6 16-column exact duplicate audit (`0` duplicate groups, `0` extra rows), HDFS saved-model verification, equal-width/frequency bin smoothing, stem-and-leaf & skewness checks, 32-day Haar wavelet compression (`8/32` coefficients), 5-week × 14-category session cube, 25-artifact lineage registry, 29-plot research gallery, native ECharts chart studio, and 15-stage methodology walkthrough.

---

## Technology Stack

- **Frontend**: React `18.3`, TypeScript `5.6`, Vite `5.4`, React Router `6.28`, Tailwind CSS `3.4` (Forest & Brass design system)
- **Visualizations & Motion**: Apache ECharts `6.1`, Three.js `0.186`, Framer Motion `11.11`, Lucide React
- **Testing & Validation**: Vitest `2.1`, React Testing Library, `tsx` build-time transpilation & invariant validation (`86` data invariants + `64` unit/parity tests)
- **Deployment**: Pure static SPA (`frontend/dist/`) with Vercel SPA rewrites (`frontend/vercel.json`)

---

## Analytical Scope & Known Limitations

- **Cohort Separation**:
  - Full-corpus descriptive analytics & exact Phase 6 audit: `42,349,874` cleaned events (`3,021,435` users; `3,021,434` in `K=2` excluding 1 outlier).
  - Completion pattern mining: `483,608` purchase sessions with known `main_category` (isolated from the archived `results/association_mining/` experiment).
  - Supervised, evolutionary & neural models: `92,521` chronologically split first-event sessions (`56,722` Train / `18,872` Valid / `16,927` Test; `6.68%` test positive rate).
  - Sample clustering: `2,500` deterministic `xxhash64(user_id)` sampled users.
- **Currency Neutrality**: All monetary amounts are displayed in neutral `monetary_units` / `units` without currency symbols.
- **Precomputed Grids & Model Export**: Mining thresholds, DBSCAN grid runs, and MLFF training/pruning curves use verified precomputed results (raw transactions, 2,500-user vectors, and MLFF weights are not shipped in the static bundle).
- **Prediction Calibration**: CART (`ROC-AUC 0.631`) and Categorical Naive Bayes (`ROC-AUC 0.623`) return uncalibrated session-level probability estimates for the entered scenario and do not identify individual users.

---

## Local Setup & Verification

```bash
cd frontend
npm ci                   # install locked dependencies
npm run transpile-data   # compile CSV/JSON artifacts from ecommerce_bigdata_showcase/ into src/data/
npm run validate-data    # verify 86 cross-table and model invariants
npm test                 # run 64 Vitest unit & Python-parity tests
npm run build            # run tsc typecheck and build static SPA to dist/
npm run dev              # start Vite dev server (http://localhost:3000)
```

### Vercel Deployment Settings

- **Root Directory**: `frontend`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Routing**: `frontend/vercel.json` rewrites `/(.*)` → `/index.html` for React Router SPA routes.
