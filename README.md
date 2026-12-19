# Food Delivery Analytics

A responsive, interactive food delivery operations dashboard that turns order activity into practical business insights. Runs entirely in the browser with no build step, external API, or third-party dependency.

## Run locally

Open `index.html` in a browser, or serve the project directory over HTTP:

```bash
python3 -m http.server 8000
```

Then visit [http://localhost:8000](http://localhost:8000).

## Dashboard

- KPI cards for revenue, completed orders, average order value, and on-time delivery.
- Daily order and revenue trends, with a 7-day, 30-day, or 90-day date range.
- City filtering, cuisine and delivery-channel breakdowns, and an at-a-glance operations summary.
- Searchable recent orders and one-click CSV export of the currently filtered dataset.
- Responsive layout, keyboard-friendly controls, and reduced-motion support.

The app generates a deterministic, representative **synthetic** dataset in the browser. It contains no customer information and should not be mistaken for real business performance.

## Deploy

The included GitHub Actions workflow publishes the static site to GitHub Pages whenever changes are pushed to `main`. In the repository settings, select **Settings → Pages → Build and deployment → GitHub Actions** once. The deployment URL is then available in the workflow run summary and the Pages settings.

To deploy elsewhere, publish the repository root as a static site; no build or install command is required.

## Project files

```text
.
├── .github/workflows/deploy.yml
├── app.js
├── index.html
├── styles.css
└── README.md
```
