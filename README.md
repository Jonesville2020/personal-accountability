# Steady Days

A phone-friendly planner for work preparation, family routines, cleaning
rotations, holidays, and time away.

## Run locally

Open `index.html` in a browser. Routines, vacations, and daily check-offs are
saved in that browser on that device using local storage; they are not synced
to an account or sent to a server.

The starter schedule assumes a Monday–Thursday workweek, leaving by 5:35 a.m.
and getting home by 5:25 p.m. It includes Sunday–Wednesday night-before work
prep, family time, gym trips on Monday/Wednesday/Friday, and a short weekly
reset for each room. Edit these in the **Routines** section. Nevada state
holidays are calculated locally, including Nevada Day and Family Day. Routines
can be set to pause on holidays or on saved vacation dates.

Nevada holiday dates are based on the [State of Nevada holiday schedule](https://tax.nv.gov/about-nevada-department-of-taxation/holiday-schedule-copy/).

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the app when changes
are pushed to `main`. In the repository's **Settings → Pages**, set the build
and deployment source to **GitHub Actions** if it is not already selected.
After the workflow completes, GitHub will show the app URL in that Pages
settings screen. Open the URL on your phone and use the browser's **Add to Home
Screen** option.

## Personalization

Your schedule stays in the browser's local storage, so clearing browser data or
switching devices will remove or not include your routines and vacation dates.
