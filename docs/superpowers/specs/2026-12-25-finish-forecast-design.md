# Finish forecast for each drive (short design)

Status: approved. Changed by the owner: shown in the editor only, not on the published
page, which keeps its original Earth view estimate.

## Intent
Show when each microtunnel drive is likely to finish, and which drives will miss
their planned finish, without entering anything twice.

## Goals
- One table in the progress page: drive, metres left, rate, forecast finish,
  planned finish, days early or late. Latest drives first.
- Recalculates from the published data.

## Not included
- Machine sequencing: drives not yet launched are forecast independently, so
  queued drives may look optimistic.
- Calendar for holidays or planned shutdowns.
- Editor, manhole page, or changes to the stored data.

## Approaches
1. Inside the tracker (chosen): nothing to re-enter; needs checking against real data.
2. Excel sheet: easy to check, but figures must be entered again.

## Rules
- Running: finish = data date + metres left / rate. Rate = metres logged in the
  last 14 calendar days / 14.
- No daily log, or launched under 14 days ago: average since launch.
- Stopped, or no progress in 14 days: labelled as such; date uses the average
  since launch and assumes work resumes on the data date.
- Not launched: start at the later of planned start and data date; rate is the
  median of completed drives of the same pipe size, else of all completed drives.
- Completed: show actual finish against planned.
- Anything that cannot be calculated shows a dash, not a guess.
- The existing "Est. breakthrough" on the Earth view uses the same result.

## Left to the builder
- New script file, loaded by the page loader in index.html; confirm publishing
  from the editor does not remove it.
- Data is read from window.MAPGEO (segs: d = drive, c = progress, d.lg = daily log).
- Test with made-up data. The owner checks the result against real figures
  before it goes to the live site.
