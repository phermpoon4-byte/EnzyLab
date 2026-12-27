# EnzyLab | virtual enzyme laboratory

This is an educational generic chromogenic assay. Constants are illustrative, not a calibration for a specific protein. No network or patient data is needed.

## Model and units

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
