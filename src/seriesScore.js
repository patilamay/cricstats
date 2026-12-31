// Says who won a series, or who leads it: [{ label: 'ODIs', text: 'India won 3–0' }, …].
// The data has a win tally per series (s.r, written by pipeline/series.js) but not how many matches were planned.
// So a series counts as over once another format has followed it, or once nothing has been played for
// longer than teams usually wait between matches (plus a few days, as results reach us late).
const WAIT = { test: 18, other: 10 };
const LEAGUE_WAIT = 30;
const DAY = 86400000;

const FORMAT = { Test: 'test', Tests: 'test', ODI: 'odi', ODIs: 'odi', T20I: 't20i', T20Is: 't20i' };
const formatOf = (comp) => String(comp || '').replace(/-[mw]$/, '');

function say({ team, hi, lo, one, rest = '' }, over) {
  if (over === null) return `${team ? `${team} ` : ''}${hi}–${lo}${rest}`;
  if (!team) return over ? `Drawn ${hi}–${lo}` : `Level ${hi}–${lo}${rest}`;
  if (over && one) return `${team} won`;
  return `${team} ${over ? 'won' : 'lead'} ${hi}–${lo}${rest}`;
}

// matches: the series' matches we have at hand, if any. today: yyyy-mm-dd.
export function seriesScore(s, matches = [], today = new Date().toISOString().slice(0, 10)) {
  const since = (date) => (Date.parse(today) - Date.parse(date)) / DAY;
  if (!s.r) return s.g === 'Leagues' && since(s.to) <= LEAGUE_WAIT ? [{ text: 'Still being played' }] : [];

  // true: over, false: may go on, null: can't tell.
  const over = (format) => {
    const wait = format === 'test' ? WAIT.test : WAIT.other;
    if (since(s.to) > wait) return true;
    const last = matches.filter((m) => formatOf(m.c) === format).map((m) => m.date).sort().pop();
    if (!last) return null;
    return since(last) > wait || matches.some((m) => formatOf(m.c) !== format && m.date > last);
  };

  // "New Zealand 1, Australia 0, 2 drawn or no result"
  const plain = s.r.match(/^(.+) (\d+), (.+) (\d+?)(?:, (\d+) drawn or no result)?$/);
  if (plain && s.c.length === 1) {
    const [, team, hi, , lo, other] = plain;
    const format = formatOf(s.c[0]);
    if (hi === '0' && lo === '0') return [{ text: format === 'test' ? 'Drawn' : 'No result' }];
    const rest = other ? `, ${other} ${format === 'test' ? 'drawn' : 'without a winner'}` : '';
    return [{ text: say({ team: hi === lo ? null : team, hi, lo, rest }, over(format)) }];
  }

  // "India: ODIs 2–1, T20Is 3–0" or "Test: drawn, ODIs: India 3–0, T20Is: 1–1"
  const lead = s.r.match(/^(.+?): (?=(?:Tests?|ODIs?|T20Is?) )/);
  const parts = (lead ? s.r.slice(lead[0].length) : s.r).split(', ').map((p) => p.match(/^(Tests?|ODIs?|T20Is?):? (?:(drawn|no result)|(?:(.+) )?(\d+)–(\d+))$/));
  if (parts.some((p) => !p)) return [{ text: s.r }];
  return parts.map(([, label, none, team, hi, lo]) => ({
    label,
    text: none ? none[0].toUpperCase() + none.slice(1) : say({ team: team || lead?.[1], hi, lo, one: !label.endsWith('s') }, over(FORMAT[label])),
  }));
}
