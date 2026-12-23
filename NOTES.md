# Notes: things to come back to

Ideas and decisions parked for later. Newest at the top of each section.

## Bugs to fix
1. **Matches in the wrong format's list.** Fixed for men's Tests (`pipeline/test-status.js`: 124 removed,
   December 2026). The same problem remains in the ODI lists:
   - at least 125 women's Twenty20 Asia Cup and East Asia Cup matches are listed as ODIs, because
     `classify` in `pipeline/matchbox.js` reads "Asia Cup" as an ODI event; the men's East Asia Cup too;
   - about 200 men's Challenge League matches are listed as ODIs, but those teams had no ODI status.
   T20Is before 2019 (men) and July 2018 (women) between sides without T20I status need checking too.
2. **Some tables are incomplete, and a label is not good enough.** The owner wants whole information.
   Affected: season tables, most sixes, the "Since 2001, in detail" tables, and any older matches still
   missing from results and records. Career runs, wickets and averages already cover whole careers.
   - Find a source with full scorecards for older matches that we are allowed to use (licensed or open).
   - Count what is missing per format and year against the official match numbers.
   - Until a table is complete, decide whether to hide it.
   - The About page wrongly says the batting, bowling and fielding tables are all ball-by-ball only.

## Ask page
- **Loading animations: polish.** They work and are themed (bowling, batting, fielding, stadium),
  but could be smoother: proper run-up and delivery stride for the bowler, follow-through on the
  batter's drive, a wicketkeeper scene, team/player-specific scenes ("teams", "players" themes),
  and a little crowd movement in the stadium. (`src/components/PitchLoader.jsx`, end of `styles.css`)
- **Player photos in Ask answer tables.** Answers carry names but not player ids; the query would
  need to return `player_id` so the table can show a photo next to the name.
- The suggested question "India's Test record at Lord's" is affected by gaps in historical
  results (see Data below); swap it or fix the gaps.

## Data
- **Depending on Cricsheet and Wikipedia.** Safeguards to add:
  - source "adapters" so another source can replace one that disappears;
  - a "known gaps" note on the About page.
- **Historical results gaps:** all 366 England v Australia Tests now have results. 32 of them (1950–51, 1953, 1958–59, 1965–66, 1970–71, 1974–75) come from `pipeline/data/ashes-gaps.json`, because their scorecards were removed from Wikipedia in March 2026. Other teams' older Tests may still have gaps, so win/loss facts are avoided.
- **Eoin Morgan's team** shows "Ireland, Kolkata Knight Riders" rather than England first.
- **Player photos** come from Wikidata's "image" (P18) on Wikimedia Commons; players without one show
  initials. Could add a manual override list for wrong or missing photos.

## Brand and site
- Logo: tweak the bails in the "Rising stumps" mark.
- Once askcricstats.com has settled, drop `https://patilamay.github.io` from `worker/wrangler.toml`, Google and Supabase.
- Licence for the code (MIT?) — undecided.

## Accounts
- Sign in with Apple (Google only for now).
