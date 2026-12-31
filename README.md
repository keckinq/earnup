# Earnup

**Live app:** https://keckinq.github.io/earnup/

Earnup is a hosted research app for automatable earning platforms.

It includes:

- 121-platform research directory
- Search, sorting, filters, favourites, and CSV export
- AI and automation route checker
- 10 interactive pathway checklists
- 6 starter stacks
- Side-by-side platform comparisons
- Adjustable income-planning calculator

## Run locally

```sh
cd /Users/cade/earnup
python3 -m http.server 8123
```

Open `http://127.0.0.1:8123/`.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository named `earnup`.
2. Open **Settings → Pages**.
3. Set **Source** to `Deploy from a branch`.
4. Select the `main` branch and `/` root folder.
5. Open the generated Pages URL.

The app is plain HTML, CSS, and JavaScript and needs no build step.
