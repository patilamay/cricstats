// Franchises that changed their name. Career tables and team totals use today's name, so one team is one
// row; scorecards and results keep the name the team had on the day.
// Only the same franchise renamed belongs here: Sunrisers Hyderabad replaced Deccan Chargers, and Jamaica
// Kingsmen replaced Jamaica Tallawahs, as new teams.
const RENAMED = {
  'Royal Challengers Bangalore': 'Royal Challengers Bengaluru', // IPL 2024, WPL 2025
  'Delhi Daredevils': 'Delhi Capitals', // IPL 2019
  'Kings XI Punjab': 'Punjab Kings', // IPL 2021
  'Rising Pune Supergiants': 'Rising Pune Supergiant', // IPL 2017
  'Barbados Royals': 'Barbados Tridents', // CPL: Tridents to 2020, Royals 2021-25, Tridents again in 2026
  'St Lucia Zouks': 'St Lucia Kings', // CPL 2021
  'St Lucia Stars': 'St Lucia Kings', // CPL 2017-18
  'Trinidad & Tobago Red Steel': 'Trinbago Knight Riders', // CPL 2016
  'Sharjah Warriors': 'Sharjah Warriorz', // ILT20 2025
  'Oval Invincibles': 'MI London', // The Hundred 2026
  'Northern Superchargers': 'Sunrisers Leeds', // The Hundred 2026
  'Manchester Originals': 'Manchester Super Giants', // The Hundred 2026
  // One country, two names
  UAE: 'United Arab Emirates',
  'United States': 'United States of America',
  Swaziland: 'Eswatini',
};

export const teamNow = (name) => RENAMED[name] || name;
