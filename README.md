# StatLab — Interactive Data Science & Statistics Simulation Platform

An interactive browser-based simulation workbench built for **Term Project Option 3 (Simulation Website Clone / Interactive Simulation Platform)**, structured cleanly with separated HTML, CSS, and JavaScript files and zero external build dependencies.

## Repository Structure

```text
├── index.html      # Semantic UI layout and interactive module controls
├── styles.css      # Responsive grid styling, cards, and dark/light theme variables
├── app.js          # Canvas rendering engine and statistical/ML simulation logic
├── README.md       # Project overview, mathematical summary, and deployment guide
└── .gitignore      # Standard macOS/Windows/IDE ignore rules
```

## Simulation Modules

1. **Central Limit Theorem & Sampling Distribution (`01`)**
   - Supports **Uniform**, **Right-Skewed**, **Bimodal**, **Normal**, and **Custom** (hand-drawn probability density directly on the top canvas).
   - Animates repeated sample draws of size $n$ and compares the empirical distribution of $\bar{X}_n$ against the theoretical $\mathcal{N}(\mu, \sigma^2 / n)$ curve.

2. **Gradient Descent Optimizer Race (`02`)**
   - Click anywhere on the contour surface to seed starting parameters $(w_1, w_2)$.
   - Compares **SGD**, **Momentum**, **RMSProp**, and **Adam** simultaneously across **Isotropic Convex Bowl**, **Ill-Conditioned Ravine**, **Rosenbrock Banana Valley**, and **Non-Convex Multi-Minima** landscapes with a live loss convergence plot.

3. **K-Means vs. DBSCAN Clustering Explorer (`03`)**
   - Side-by-side comparison of iterative **K-Means** clustering (with live WCSS inertia) and **DBSCAN** density clustering ($\varepsilon$ and `minPts`, highlighting noise points).
   - Supports **Gaussian Blobs**, **Two Interleaving Moons**, **Concentric Rings**, **Anisotropic Stretched** datasets, and clicking to add custom points.

## How to Run Locally or Host on GitHub Pages

- **Local:** Open `index.html` directly in any modern browser, or run `python3 -m http.server 8000` in the repository directory.
- **GitHub Pages:** Push all files to your GitHub repository, open **Settings → Pages**, choose the `main` branch and `/ (root)` folder, and save.
