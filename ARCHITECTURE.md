# EnzyLab | virtual enzyme laboratory

This educational model covers GA₃-induced cereal amylase and a classic chromogenic assay. Constants are illustrative, not a calibration for a specific protein. No network or patient data is needed.

## GA₃ malting and assay presets

The UI starts in the 580 nm starch–iodine preset, with 10 mg/L GA₃, pH 5.3, 20 mM CaCl₂ and β-amylase pretreatment enabled. DNS uses 540 nm and pH 5.3. The general assay retains the reference constants below. Changing preset loads a 30 s reference sample. Changing GA₃ or pretreatment recomputes a fresh extract at the same elapsed time. Wavelength adjustments alone do not change chemistry. Previous notebook entries are read as classic assays.

* Cereal substrate is expressed as hydrolysable starch equivalents in mM. Enzyme concentration denotes the basal extract scale before induction. Both pKa values shift by −1.7 to center the ionization curve at pH 5.3. For spray concentration G (mg/L), α-amylase Vapp is multiplied by 1 + 2G/(10+G). This illustrative saturating response matches the supplied twofold Riceberry reference at 10 mg/L. Basal α remains at G = 0. Use the matched T0 response to estimate the induced increment.
* Untreated cereal extract adds a GA₃-independent β flux with Vβ = 0.5 E a b f µM/s, sharing apparent Km and thermal decay with α for the integrated model. Add the two V values before integration. The coefficient is illustrative. The 70 °C, 15 min CaCl₂ pretreatment is idealized complete β suppression and complete α retention, distinct from changing the assay bath. Calcium is assay metadata, not a fitted activation term. Enzyme-free controls contain neither enzyme.
* The iodine analyte is **remaining starch** S, with peak extinction 0.2 mM⁻¹ cm⁻¹. DNS measures **reducing sugar equivalents** P with peak extinction 6 mM⁻¹ cm⁻¹. Each Gaussian band is centered on the selected assay peak with width 42 nm. Iodine average rate is 1000(S₀ − A/(εl))/t. DNS uses the classic product formula. The standards use six points from 0 to 10 mM starch or 0 to 0.1 mM product. Extinctions, spectral shape and stoichiometry are illustrative, not a substitute for a measured calibration.
* Casting spray uses 0.05 mL/g per replicate. For mass M g and N replicates, final volume V = 0.05 MN mL per dose group. A dose D mg/kg requires G = 20D mg/L or 1000G/346.38 µM. Stock A contains 1 mg active GA₃/mL and 2% v/v pure ethanol. For A mL, use 100A/purity% mg of powder and 0.02A/0.95 mL of 95% ethanol, then dilute to A. Stock B is A diluted tenfold with DI water, containing 0.2% ethanol. Use Bᵢ = VG/100 mL and supplement with 1000(0.0008V − 0.002Bᵢ)/0.95 µL of 95% ethanol. Top up to V with DI water. The displayed water volumes assume additive volumes. Use calibrated final-volume marks in practice. Stocks scale in 100 mL batches to cover the total requirement.
* Project reference values for aqueous decay at 30 °C are k = 0.016 and 0.032 h⁻¹ for pH 5 and 7. The remaining fraction is exp(−kt), with half-life ln(2)/k. The crop comparisons and stability data are user-supplied project references.
* Seedling length L in mm follows dL/dt = rL(1 − L/K). The analytic solution L = K/[1 + (K/L₀ − 1)exp(−rt)] is evaluated every two hours to 120 h. K = 80 mm and r = 0.045 + 0.035G/(10+G) h⁻¹ are illustrative. The mean summarizes 120 simulated units per scenario with rate multipliers evenly spaced from 0.9 to 1.1 and 5 seeds per unit with initial lengths 0.8–1.2 mm in 0.1 mm steps. The untreated comparison uses the same units. These are deterministic predictions, independent of notebook ANOVA.

## Classic model and shared units

State is in mM for S (initial 5), P and inhibitor I, µM for enzyme E (initial 1), seconds for elapsed time, °C for the bath (initial 37) and dimensionless pH (initial 7). T = °C + 273.15 K, Tr = 310.15 K. Km = 2 mM, Ki = 1 mM, kcat = 2 s⁻¹. Initial I = 0, no inhibition. R = 8.314 J mol⁻¹ K⁻¹.
* Relative turnover a = exp[(42000/R)(1/Tr − 1/T)]. Ionization b = (1 + 2×10^((pKa1−pKa2)/2))/(1 + 10^(pKa1−pH) + 10^(pH−pKa2)), pKa1 = 6, pKa2 = 8. Thus b peaks at 1.
* Active fraction f starts at 1. First-order irreversible thermal loss k = 0.01 exp[(220000/R)(1/333.15 − 1/T)] s⁻¹. f(t+dt) = f(t) exp(−k dt). Cooling does not restore activity. A new sample resets f.
* V = kcat E a b f (µM/s). Write q = 1 + I/Ki. (α,α′) = (1,1) for none, (q,1) competitive, (q,q) pure noncompetitive, (1,q) uncompetitive. Vapp = V/α′, Kapp = Km α/α′. v(S) = Vapp S/(Kapp+S). Lineweaver–Burk y = 1/v = Kapp/Vapp x + 1/Vapp, x = 1/S for positive rates and concentrations.
* Integrated progress at fixed settings per interval solves Pstep + Kapp ln(Sold/Snew) = Vapp(start) (1−exp(−k dt))/(1000 k) by bisection. Pstep = Sold−Snew, total P = S₀−S. Kinetics graphs show instantaneous rate laws for the current active fraction. The notebook distinguishes initial concentration, remaining S, instantaneous rate and measured endpoint average rate.
* Beer–Lambert absorbance A = ε(λ) l P, l = 1 cm. Gaussian band ε = 10 exp(−0.5((λ−405)/42)²) mM⁻¹ cm⁻¹. Initial wavelength 405 nm. Matrix background B = 0.08 AU by default. Raw sample A+B+d+n₁, matching blank B+d+n₂. Drift d = 0.0002 t AU when enabled, independent Box–Muller Gaussian errors n with σ = 0.004 AU when enabled. Initially noise and drift off, blank subtraction on. Net = raw − blank if selected. Average observed rate = 1000 × net / (ε l t), undefined at zero time. Negative measurements are retained.
* Standards use known product concentrations and the same optical model. Ordinary least squares slope = Σ(x−x̄)(y−ȳ)/Σ(x−x̄)², intercept = ȳ−slope x̄, R² = 1−SSE/SST. Undefined fits are marked unavailable.
* Pipette series uses Sᵢ = S₀ / factorⁱ, i=0…4, with matched final volume. Positive control omits inhibitor, negative omits enzyme, blank omits substrate and enzyme. Each replicate starts fresh. Group measurements by treatment within a single protocol run. Mean = Σx/n, sample SD = √(Σ(x−x̄)²/(n−1)). One-way ANOVA on endpoint absorbance uses F = [Σ nᵢ(x̄ᵢ−x̄)²/(g−1)] / [ΣΣ(xᵢⱼ−x̄ᵢ)²/(N−g)]. Right-tail p from the F distribution. Require residual degrees of freedom and positive within-group variance. Interpret only under independence, normal errors and equal variance.
* Molecular view is a qualitative particle illustration. Speeds scale with √(T/Tr), particle populations with concentrations, encounters and binding depend on proximity and activity. It does not supply numerical rates to the assay.

## State and rendering

React owns settings, current sample (elapsed, remaining substrate and active fraction), run/pause state, instrument settings, language, notebook and view selection. The initial bench loads a 30 s example for immediate inspection. A fresh run starts at t=0. Changes to composition prepare a new sample. Temperature and pH affect subsequent steps without undoing damage. The simulation advances from elapsed clock deltas. A reading is sampled once per update and reused when recorded. Protocol runs compute fresh independent endpoints without disturbing the bench. Notebook snapshots and language persist in localStorage. Exports flatten recorded snapshots only.

src/science holds pure kinetics and instrument functions, src/analysis holds fitting, statistics and export, src/scene3d renders the bench and instanced particle illustration with a non-WebGL alternative. SVG charts consume the same equations as the bench. Vite builds a client-only application.

## GA₃ Assays

`src/science/ga3.ts` contains deterministic, unit-tested project equations. The lazy `src/analysis/Ga3Simulator.tsx` owns the controls and passes model outputs to Recharts. Leaving the tab resets those controls. These simulations never change the active bench sample, generate replicate observations or enter the notebook ANOVA. The input D is mg active GA₃/kg grain. The bench uses spray concentration G in mg/L. With the project's spray volume, G = 20D.

### Dry malt activity

Evaluate each time at nine D values from 0 to 2 in steps of 0.25. Activity is in U/g dry malt. The α response includes basal activity at D = 0. The β contribution has a small dose dependence in these supplied malting curves. The Virtual Lab retains its independent, dose-invariant β background in µM/s.

| Malting time | α activity | Native β activity |
| --- | --- | --- |
| 24 h | 7.5 + 42.5D/(0.45 + D) | 104 + 4.5D |
| 48 h | 19 + 114D/(0.38 + D) | 114 + 5D |
| 72 h | 34 + 186D/(0.34 + D) | 120 + 5.5D |

The default 70 °C, 15 min pretreatment with 2 mM CaCl₂ sets β to zero and leaves α unchanged. This is an idealized selectivity assumption. The 20 mM CaCl₂ in the iodine assay is a separate condition. Apparent activity A = α + β. At 72 h, T0 = A(0), T4 = A(2), fold = T4/T0 and β interference = 100β(0)/T0 percent. T4 denotes the highest of the five spray treatments. The extra grid points sample the response between those treatments.

### Stability and growth

- The 30 °C decay calculation uses C(t) = C₀ exp(−kt) in mg/L for t in hours. The pH 5 and 7 rate constants are 0.016 and 0.032 h⁻¹. Half-life = ln(2)/k. The simulated 114 °C autoclave step leaves 7.5% active, followed by pH 7 decay, giving 0.075 C₀ exp(−0.032t). Curves sample 0–96 h every 4 h. The slider evaluates the equation at the selected hour, including hours between plotted points.
- The acrospire model uses L₀ = 2 mm and K = 30–70 mm. At dose D, r = 0.062 + 0.088D/(0.4+D) h⁻¹. With q = (K−L₀)/L₀, the solution L(t) = K/(1+q exp(−rt)) gives dL/dt = rL(1−L/K). The maximum rate rK/4 occurs at t* = ln(q)/r where L = K/2. The treated and D = 0 curves share K and are evaluated every 3 h through 96 h. The separate Data Analysis seedling study retains its original 120 h cohort and spray-concentration units.

## Structural data and rendering

`src/structural/MolecularLab.tsx` mounts a 3Dmol viewer only after selecting **3D Molecules** and detecting WebGL 2. The bench loads its own Three.js scene on demand. `src/structural/structures.ts` validates HTTP status and coordinate format, cancels pending requests on unmount and falls back on timeout or invalid content.

- [PubChem CID 6466](https://pubchem.ncbi.nlm.nih.gov/compound/6466) provides the GA₃ conformer. The 5.5 s live SDF request falls back to the embedded 47-atom conformer in `src/data/ga3Sdf.ts`. Hydrogens are retained. Functional groups use one-based PubChem serials converted to zero-based atom selections for styles and label anchors. These selections assume the CID 6466 atom order.
- [RCSB PDB 2ZSH](https://www.rcsb.org/structure/2ZSH) provides the 1.80 Å Arabidopsis GID1A receptor (chain A), GA₃ ligand and GAI DELLA fragment (chain B). The 6.5 s request falls back to `public/fallback/2zsh-lite.pdb`, a solvent-stripped copy with both chains, secondary structure and ligand connectivity. Pocket selection includes whole protein residues within 4.5 Å of GA₃. PDB coordinates are CC0. See [Murase et al., Nature 456, 459–463 (2008)](https://doi.org/10.1038/nature07519).
- `SignalingDiagram.tsx` relates the receptor structure to cereal aleurone signaling. SLN1 and SLR1 are the barley and rice DELLA examples. The downstream signaling steps are schematic. Structure references provide coordinates and molecular context. The project supplies the activity, stability and growth parameters.

The viewer owns an isolated canvas, cleans up its model and surfaces on unmount and reads the latest spin preference after the request resolves. Language and theme changes update labels and background in place. The Vite compatibility plugin disables 3Dmol's optional evaluation of string callbacks. The app uses function callbacks only. The 3Dmol license ships in `public/3dmol-LICENSE.txt`.

## State and numerical safeguards

- The root reads `enzylab.theme` before paint and persists light/dark alongside `enzylab.thai` and `enzylab.rows.1`. Notebook hydration checks for an array before migrating legacy classic rows. CSV uses CRLF records and doubles embedded quotes in quoted fields.
- Nonpositive integration intervals leave the sample unchanged. For |k dt| below 10⁻¹² the integrated exposure uses the limit dt. When ε < 10⁻⁶ the inverse optical rate is unavailable. Raw, blank and net absorbance are still recorded.
- The optical snapshot depends on substrate, elapsed time, remaining substrate and instrument settings. A paused pH or bath change affects kinetics without drawing new noise. Standards only depend on elapsed time when drift is enabled. Matched subtraction removes common drift while independent noise remains.
