# Notes: things to come back to

Ideas and decisions parked for later. Newest at the top of each section.

## Bugs to fix
1. **Wrong dates in women's ODIs.** 13 matches in 5 series (2005-2008, e.g. England v New Zealand,
   February 2008) share one date per series, because Wikipedia's boxes do. Correct them by hand.
   (Unofficial matches and matches in the wrong format's list were fixed in December 2026: see
   `pipeline/official.js`. Update its periods when the ICC changes who has ODI status.)
2. **Some tables are incomplete, and a label is not good enough.** The owner wants whole information.
   Affected: season tables, most sixes, the "Since 2001, in detail" tables, and any older matches still
   missing from results and records. Career runs, wickets and averages already cover whole careers.
   - Counted on 23 December 2026. Share of our matches with full player data: men's Tests 35%, ODIs 63%,
     T20Is 92%; women's Tests 17%, ODIs 45%, T20Is 84%. Matches missing altogether, against the official
     totals on Wikipedia: about 38 men's Tests, 8 women's Tests, 180 women's ODIs and 60 men's T20Is
     (men's ODIs and women's T20Is not counted yet).
   - Best source found: CricArcade (cricarcade.com) has full scorecards for 2,537 men's Tests (1877 to
     March 2024) and 4,981 men's ODIs (1971 on). Its pages declare the Open Data Commons Attribution
     licence, but only say the older cards come from "published match records", so ask the owner for
     permission and the source before using it. No fours or sixes on the old cards checked, no women's
     matches, no T20Is.
   - Ruled out: Cricket Database (cricketdatabase.com). Its terms ban republishing in bulk and
     competing products.
   - Hidden until complete (`isComplete` and `SHORT_SEASONS` in `src/seo.js`): international season tables,
     most sixes and the "Since 2001, in detail" view, plus ten early WBBL, BBL and CPL seasons.
   - CricArcade was emailed for permission on 23 December 2026.
   - Still partial: the by-competition tables on player pages, WBBL, BBL and CPL career totals (matches
     missing from those early seasons), and Ask answers about international years, fours and sixes.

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
  - done December 2026: a refresh starts from our saved Cricsheet files, so being blocked there only delays new matches;
  - a "known gaps" note on the About page.
- **Historical results gaps:** all 366 England v Australia Tests now have results. 32 of them (1950–51, 1953, 1958–59, 1965–66, 1970–71, 1974–75) come from `pipeline/data/ashes-gaps.json`, because their scorecards were removed from Wikipedia in March 2026. Other teams' older matches still have gaps (December 2026, ours against Wikipedia's team tables: Australia 360 of 400 women's ODIs; England 1,088 of 1,101 Tests; men's ODIs are further behind), so the internationals show no wins, win rates, lowest totals or match counts. Career bests from missing matches are added to the records (`withCareerBests`).
- **Eoin Morgan's team** shows "Ireland, Kolkata Knight Riders" rather than England first.
- **Player photos** come from Wikidata's "image" (P18) on Wikimedia Commons; players without one show
  initials. Could add a manual override list for wrong or missing photos.

## Brand and site
- Logo: tweak the bails in the "Rising stumps" mark.
- Once askcricstats.com has settled, drop `https://patilamay.github.io` from `worker/wrangler.toml`, Google and Supabase.
- Licence for the code (MIT?) — undecided.

## Accounts
- Sign in with Apple (Google only for now).
