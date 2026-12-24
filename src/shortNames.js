// Short forms for tight places, such as chart labels and tooltips. Countries use the broadcasters' codes; clubs use their
// initials (GT, RCB, CSK), except where people know them by something else.
const COUNTRIES = {
  Afghanistan: 'AFG', Australia: 'AUS', Bangladesh: 'BAN', Canada: 'CAN', England: 'ENG', 'Hong Kong': 'HK', India: 'IND', Ireland: 'IRE',
  Kenya: 'KEN', Namibia: 'NAM', Nepal: 'NEP', Netherlands: 'NED', 'New Zealand': 'NZ', Oman: 'OMA', Pakistan: 'PAK', 'Papua New Guinea': 'PNG',
  Scotland: 'SCO', 'South Africa': 'SA', 'Sri Lanka': 'SL', Uganda: 'UGA', 'United Arab Emirates': 'UAE', 'United States of America': 'USA',
  'West Indies': 'WI', Zimbabwe: 'ZIM',
};
const CLUBS = {
  'Punjab Kings': 'PBKS', 'Kings XI Punjab': 'KXIP', 'Sunrisers Hyderabad': 'SRH', 'Rising Pune Supergiant': 'RPS', 'Rising Pune Supergiants': 'RPS',
  'Pune Warriors': 'PWI', 'Gujarat Lions': 'GL', 'Gujarat Giants': 'GG', 'UP Warriorz': 'UPW', 'Delhi Daredevils': 'DD', 'Deccan Chargers': 'DCH',
  'Adelaide Strikers': 'STR', 'Brisbane Heat': 'HEA', 'Hobart Hurricanes': 'HUR', 'Melbourne Renegades': 'REN', 'Melbourne Stars': 'STA',
  'Perth Scorchers': 'SCO', 'Sydney Sixers': 'SIX', 'Sydney Thunder': 'THU',
  'MI Cape Town': 'MICT', 'MI Emirates': 'MIE', 'MI London': 'MIL', 'MI New York': 'MINY', 'Sunrisers Eastern Cape': 'SEC', 'Sunrisers Leeds': 'SRL',
  'St Kitts and Nevis Patriots': 'SKNP', 'Antigua and Barbuda Falcons': 'ABF', 'Trinidad & Tobago Red Steel': 'TTRS', Rawalpindiz: 'RWP',
};

export function shortTeam(name = '') {
  const n = name.replace(/ Women$/, '');
  return COUNTRIES[n] || CLUBS[n] || (/ /.test(n) ? n.split(/\s+/).map((w) => w[0]).join('').toUpperCase() : n);
}

// "c SPD Smith b MA Starc" -> "c Smith b Starc": initials go, full first names and "de Villiers" stay.
export const shortHow = (how = '') => how.replace(/\b[A-Z]+ (?=[A-Za-z])/g, '');

// "Sachin Tendulkar" -> "S Tendulkar", so a phone row stays on one line. Initials (MS Dhoni) and single names stay as they are.
export const initialName = (name = '') => name.replace(/^(\p{Lu})\p{Ll}[\p{L}'’-]* (?=.)/u, '$1 ');
