// Which men's matches count as Tests. Wikipedia uses the same match boxes for other multi-day matches
// (the ICC Intercontinental Cup, tour matches from before a country had Test status), so a match only
// counts if both teams were Test nations on the day it started.

// First Test of each country.
export const FIRST_TEST = {
  Australia: '1877-03-15', England: '1877-03-15', 'South Africa': '1889-03-12', 'West Indies': '1928-06-23',
  'New Zealand': '1930-01-10', India: '1932-06-25', Pakistan: '1952-10-16', 'Sri Lanka': '1982-02-17',
  Zimbabwe: '1992-10-18', Bangladesh: '2000-11-10', Ireland: '2018-05-11', Afghanistan: '2018-06-14',
};

// The only Test between a country and an invited side: Australia v ICC World XI, October 2005.
const isSuperTest = (m) => m.teams.includes('Australia') && m.teams.includes('ICC World XI') && m.date.startsWith('2005-10');

export const isOfficialTest = (m) => isSuperTest(m) || m.teams.every((t) => FIRST_TEST[t] && m.date >= FIRST_TEST[t]);
