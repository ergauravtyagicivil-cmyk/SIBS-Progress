# Finish Forecast Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkboxes.

**Goal:** One table forecasting the finish of every drive, inside the tracker.
**Architecture:** `sibs-forecast.js` holds pure calculation plus the button and panel; reads `window.MAPGEO.segs` and the page's `AS` date.
**Tech Stack:** Plain browser JavaScript, `node --test`, Playwright for the panel.
**Spec:** docs/superpowers/specs/2026-12-25-finish-forecast-design.md

## Global Constraints
- No new dependencies. No change to stored data, editor or manhole page.
- 14 calendar days including the data date. Dates are `YYYY-MM-DD`, computed in UTC.
- Anything that cannot be calculated shows a dash.

## Review Focus
- Time zones shifting a date by a day.
- Log entries after the data date, or two entries on one day.
- Launch date after the data date, or missing.
- Page data missing when the button is pressed.
- Drive names containing HTML characters.

### Task 1: Calculation
**Files:** Create `sibs-forecast.js`, `tests/forecast.test.js`
**Interfaces:** `driveForecast(d, c, segs, asAt) -> {state, left, rate, basis, finish, planned, diff}`; `buildForecast(segs, asAt) -> rows` sorted latest first, completed last.
- [x] Write failing tests for every rule in the spec and Review Focus
- [x] Implement; `node --test tests/*.test.js` passes; commit

### Task 2: Panel, page loader, Earth view pop-up
**Files:** Modify `sibs-forecast.js`, `index.html` (loader line), `sibs-globe.js` (`machineView`)
- [x] Button "Finish forecast" beside the map controls, table panel, script tag after `sibs-mapfit.js`
- [x] Pop-up "Est. breakthrough" uses `driveForecast`
- [x] Check in a browser with made-up data on phone and laptop widths; commit
