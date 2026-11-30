# Steady Days

A phone-friendly planner for work preparation, family routines, cleaning
rotations, household inventory, shopping, donations, holidays, and time away.

## Run locally

Open `index.html` in a browser. Routines, vacations, and daily check-offs are
saved in that browser on that device using local storage; they are not synced
to an account or sent to a server.

The dashboard is designed for landscape. If you see the rotation prompt, turn
your device sideways and turn off rotation lock if needed. The installed app
requests landscape orientation, but device and browser support varies.

The **Today** page records each check-in time, shows due/overdue routines, and
lets you snooze a due reminder for 15 minutes. Enable browser notifications
for phone alerts. Notifications depend on browser support and permission, and
are only checked while the app is open; this static site cannot guarantee
alarms when the browser or phone has closed it.

The weekly reset is seeded for Friday, with nightly prep Sunday through
Wednesday; change the days and times under **Routines**. The **Upcoming** page
tracks appointments and bills, including past-due and completed items. These
are one-time entries; add a new date for the next bill.

Use **Phone calendar** on an upcoming item or **Calendar** on a routine to
download an `.ics` file, then open it in your phone calendar and confirm the
15-minute alert. Routine exports repeat weekly, but holiday and vacation pause
rules are not included. Changes made in the app do not update previously
imported calendar events; edit or remove those in the calendar app.
Calendar applications may handle imported alerts differently.

The **Home** page tracks pantry, household, and clothing items by quantity,
shop-at threshold, desired amount to keep, use-by date, person, and clothing
size. Low items appear on the shopping list with a suggested amount to buy.
Surplus above the desired keep-at-home amount can be queued for donation without
reducing the home count until you confirm it was donated. Add one-off shopping
and donation items there as well.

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

Your routines, check-in history, inventory, shopping list, and vacation dates
stay in the browser's local storage, so clearing browser data or switching
devices will remove or not include your information.
