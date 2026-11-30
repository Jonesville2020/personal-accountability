# Tiny Wins

A small, phone-friendly daily checklist. Add a few actions that matter to you,
check them off as you go, and start fresh each day.

## Run locally

Open `index.html` in a browser. Your checklist is saved in that browser on that
device using local storage; it is not synced to an account or sent to a server.

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the app when changes
are pushed to `main`. In the repository's **Settings → Pages**, set the build
and deployment source to **GitHub Actions** if it is not already selected.
After the workflow completes, GitHub will show the app URL in that Pages
settings screen. Open the URL on your phone and use the browser's **Add to Home
Screen** option.

## Personalization

The starter checklist is only an example. Edit or remove items in the app.
Checklist content stays in the browser's local storage, so clearing browser
data or switching devices will remove or not include your items.
