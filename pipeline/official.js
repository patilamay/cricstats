// Which international matches are official. Wikipedia uses the same match boxes for matches that never
// counted (four-day Intercontinental Cup games, qualifiers between teams without ODI status), so a match
// only counts if both teams had status in that format on the day.
//
// Periods are [first day, last day]; no last day means the team still has status. Short ones are single
// tournaments where the ICC gave every match official status. Sources: Wikipedia's articles on each
// format, checked against every international match Cricsheet has.

const TEST = {
  Australia: '1877-03-15', England: '1877-03-15', 'South Africa': '1889-03-12', 'West Indies': '1928-06-23',
  'New Zealand': '1930-01-10', India: '1932-06-25', Pakistan: '1952-10-16', 'Sri Lanka': '1982-02-17',
  Zimbabwe: '1992-10-18', Bangladesh: '2000-11-10', Ireland: '2018-05-11', Afghanistan: '2018-06-14',
  'ICC World XI': [['2005-10-14', '2005-10-17']], // the Super Test
};

const ODI = {
  Australia: '1971-01-05', England: '1971-01-05', 'New Zealand': '1973-02-11', Pakistan: '1973-02-11',
  'West Indies': '1973-09-05', India: '1974-07-13', 'South Africa': '1991-11-10',
  'Sri Lanka': [['1975-06-07', '1979-06-23'], ['1982-02-13']],
  Zimbabwe: [['1983-06-09', '1983-06-25'], ['1987-10-08', '1987-11-08'], ['1992-02-22', '1992-03-25'], ['1992-10-25']],
  Bangladesh: [['1986-03-30', '1986-04-06'], ['1988-10-26', '1988-11-04'], ['1990-04-25', '1990-05-04'], ['1990-12-25', '1991-01-04'], ['1995-04-05', '1995-04-14'], ['1997-07-14', '1997-07-26'], ['1997-10-10']],
  Ireland: '2006-06-13', Afghanistan: '2009-04-19',
  Kenya: [['1996-02-14', '1996-03-17'], ['1996-09-28', '1996-10-06'], ['1997-10-10', '2014-01-30']],
  Canada: [['1979-06-09', '1979-06-23'], ['2003-02-09', '2003-03-23'], ['2006-05-16', '2014-01-28'], ['2023-03-27', '2026-12-21']],
  Bermuda: [['2006-05-17', '2009-04-08']],
  Netherlands: [['1996-02-14', '1996-03-17'], ['2002-09-12', '2002-09-30'], ['2003-02-09', '2003-03-23'], ['2006-07-04', '2014-01-28'], ['2018-08-01']],
  Scotland: [['1999-05-14', '1999-06-20'], ['2006-06-27']],
  'United Arab Emirates': [['1994-04-13', '1994-04-22'], ['1996-02-14', '1996-03-17'], ['2004-07-16', '2004-08-01'], ['2008-06-24', '2008-07-06'], ['2014-02-01']],
  'Hong Kong': [['2004-07-16', '2004-08-01'], ['2008-06-24', '2008-07-06'], ['2014-05-01', '2018-03-17'], ['2018-09-15', '2018-09-28']],
  'Papua New Guinea': [['2014-11-08', '2023-04-05']],
  Namibia: [['2003-02-09', '2003-03-23'], ['2019-04-27']],
  'United States of America': [['2004-09-10', '2004-09-25'], ['2019-04-27']],
  Nepal: '2018-08-01', Oman: '2019-04-27',
  Jersey: [['2023-03-26', '2023-04-05'], ['2026-12-04']],
  Italy: [['2026-12-04', '2026-12-21']], Uganda: [['2026-12-04', '2026-12-21']], Kuwait: [['2026-12-04', '2026-12-21']],
  'East Africa': [['1975-06-07', '1975-06-21']],
  'ICC World XI': [['2005-01-10', '2005-01-10'], ['2005-10-05', '2005-10-09']],
  'Asia XI': [['2005-01-10', '2007-06-10']], 'Africa XI': [['2005-08-17', '2007-06-10']],
};

const ODI_W = {
  Australia: '1973-06-20', England: '1973-06-20', 'New Zealand': '1973-06-20', India: '1978-01-01',
  'West Indies': '1979-06-06', Pakistan: '1997-01-28', 'South Africa': '1997-08-05', 'Sri Lanka': '1997-11-25',
  Bangladesh: '2011-11-24', Zimbabwe: '2021-04-01', Ireland: '1987-06-28',
  Netherlands: [['1984-08-08', '2011-11-24'], ['2022-05-25']],
  Denmark: [['1989-07-19', '1999-07-21']],
  Scotland: [['2001-08-10', '2001-08-12'], ['2003-07-21', '2003-07-26'], ['2022-05-25']], Thailand: '2022-05-25', 'Papua New Guinea': '2022-05-25',
  'United States of America': [['2022-05-25', '2025-05-03']], 'United Arab Emirates': '2025-05-04',
  'International XI': [['1973-06-20', '1982-02-07']], 'Young England': [['1973-06-20', '1973-07-28']],
  Jamaica: [['1973-06-20', '1973-07-28']], 'Trinidad and Tobago': [['1973-06-20', '1973-07-28']], 'Trinidad & Tobago': [['1973-06-20', '1973-07-28']],
  Japan: [['2003-07-21', '2003-07-26']], // the 2003 IWCC Trophy
};

// Every ICC member has had T20I status since these days, so the lists below only cover earlier matches.
const ALL_T20I = '2019-01-01';
const ALL_T20I_W = '2018-07-01';

const T20I = {
  Australia: '2005-02-17', 'New Zealand': '2005-02-17', England: '2005-06-13', 'South Africa': '2005-10-21',
  'West Indies': '2006-02-16', 'Sri Lanka': '2006-06-15', Pakistan: '2006-08-28', Bangladesh: '2006-11-28',
  Zimbabwe: '2006-11-28', India: '2006-12-01',
  Kenya: [['2007-09-01', '2014-01-30']], Scotland: '2007-09-12', Ireland: '2008-08-02', Afghanistan: '2010-02-01',
  Netherlands: '2008-08-02', Canada: [['2008-08-02', '2014-01-28']], Bermuda: [['2008-08-03', '2009-04-08']],
  Nepal: [['2014-03-16', '2015-07-17'], ['2018-07-29']], 'Hong Kong': [['2014-03-16', '2018-03-17']],
  'United Arab Emirates': '2014-03-17', 'Papua New Guinea': [['2015-07-13', '2018-03-17']], Oman: [['2015-07-25', '2017-01-19']],
  'ICC World XI': [['2017-09-12', '2018-05-31']],
};

const T20I_W = {
  Australia: '2004-08-05', England: '2004-08-05', 'New Zealand': '2004-08-05', India: '2004-08-05', 'South Africa': '2004-08-05',
  'West Indies': '2008-06-27', Ireland: '2008-06-27', Pakistan: '2009-05-25', 'Sri Lanka': '2009-06-12', Bangladesh: '2012-08-28',
  Netherlands: [['2008-07-01', '2011-08-31']],
  Thailand: '2018-06-03', Malaysia: '2018-06-03', // the 2018 Asia Cup
};

const RULES = {
  'test-m': [TEST], 'odi-m': [ODI], 'odi-w': [ODI_W], 't20i-m': [T20I, ALL_T20I], 't20i-w': [T20I_W, ALL_T20I_W],
};

const inPeriod = (periods, date) => (typeof periods === 'string' ? date >= periods
  : (periods || []).some(([from, to]) => date >= from && (!to || date <= to)));

export function isOfficial(comp, { date, teams, result, toss, article }) {
  // "India A won by 8 wickets": second elevens carry the same flags but their matches aren't internationals,
  // and nor are warm-up games.
  if (/\bA (women )?won\b/.test(`${result || ''} ${toss || ''}`) || /rising stars|warm[- ]?up/i.test(article || '')) return false;
  // A Test side playing "Zimbabwe XI" or a tour side called "the Australians" is a tour game.
  if (!teams.some((t) => / XI$/.test(t)) && /\bXI\b|\bBoard\b|President|Rest of|\b(Australians|New Zealanders|South Africans|Indians|Pakistanis|Sri Lankans|Bangladeshis|Zimbabweans)\b/.test(`${result || ''} ${toss || ''}`)) return false;
  const [table, everyoneFrom] = RULES[comp] || [];
  if (!table || (everyoneFrom && date >= everyoneFrom)) return true;
  return teams.every((t) => inPeriod(table[t], date));
}
