// The colours each side plays in or flies, for the trim on a player's page (like the bands on a cricket jumper).
const COLOURS = {
  India: ['#ff9933', '#ffffff', '#1a9a3c'], Australia: ['#ffcd00', '#00843d', '#ffcd00'], England: ['#ffffff', '#ce1126', '#ffffff'],
  Pakistan: ['#ffffff', '#0b8a45', '#ffffff'], 'New Zealand': ['#0b0b0b', '#ffffff', '#0b0b0b'], 'South Africa': ['#ffb81c', '#007a4d', '#ffb81c'],
  'Sri Lanka': ['#ffb700', '#8d153a', '#ffb700'], Bangladesh: ['#f42a41', '#006a4e', '#f42a41'], 'West Indies': ['#f5c518', '#7b0041', '#2e8b57'],
  Zimbabwe: ['#ffd200', '#d40000', '#319208'], Afghanistan: ['#d32011', '#ffffff', '#007a36'], Ireland: ['#169b62', '#ffffff', '#ff883e'],
  Scotland: ['#ffffff', '#0065bf', '#ffffff'], Netherlands: ['#ff7f1f', '#ffffff', '#2a5fb0'],
};
export const teamColours = (name) => COLOURS[String(name || '').replace(/ Women$/, '')] || ['#e5484d', '#ffffff', '#e5484d'];

// League sides: [badge colour, lettering]. Team logos are the teams' own, so their badges here are just a colour and a short name.
const CLUBS = {
  // IPL and WPL
  'Chennai Super Kings': ['#fdd017', '#17313a'], 'Deccan Chargers': ['#3a4a6b', '#fff'], 'Delhi Capitals': ['#17479e', '#fff'], 'Delhi Daredevils': ['#b3131b', '#fff'],
  'Gujarat Giants': ['#e4572e', '#17120f'], 'Gujarat Lions': ['#e8601c', '#17120f'], 'Gujarat Titans': ['#1b2133', '#e8cf8f'], 'Kings XI Punjab': ['#c8102e', '#fff'],
  'Kochi Tuskers Kerala': ['#6b2c91', '#fff'], 'Kolkata Knight Riders': ['#3a225d', '#f4cf6b'], 'Lucknow Super Giants': ['#1f6fb5', '#fff'], 'Mumbai Indians': ['#004ba0', '#fff'],
  'Pune Warriors': ['#2a7f9e', '#fff'], 'Punjab Kings': ['#d71920', '#fff'], 'Rajasthan Royals': ['#e0197d', '#fff'], 'Rising Pune Supergiant': ['#6f2a7f', '#fff'],
  'Rising Pune Supergiants': ['#6f2a7f', '#fff'], 'Royal Challengers Bangalore': ['#c8102e', '#fff'], 'Royal Challengers Bengaluru': ['#c8102e', '#fff'],
  'Sunrisers Hyderabad': ['#f26522', '#17120f'], 'UP Warriorz': ['#5b2a86', '#ffe04a'],
  // BBL and WBBL
  'Adelaide Strikers': ['#0077c2', '#fff'], 'Brisbane Heat': ['#0fb5ae', '#062a2c'], 'Hobart Hurricanes': ['#6a2c91', '#fff'], 'Melbourne Renegades': ['#d6182b', '#fff'],
  'Melbourne Stars': ['#00843d', '#fff'], 'Perth Scorchers': ['#f58220', '#17120f'], 'Sydney Sixers': ['#d9127d', '#fff'], 'Sydney Thunder': ['#a4d233', '#17313a'],
  // PSL
  'Hyderabad Kingsmen': ['#7a1f3d', '#fff'], 'Islamabad United': ['#d9232e', '#fff'], 'Karachi Kings': ['#1b4fa0', '#fff'], 'Lahore Qalandars': ['#7fbf2a', '#17313a'],
  'Multan Sultans': ['#0f7f7a', '#fff'], 'Peshawar Zalmi': ['#f7d117', '#17313a'], 'Quetta Gladiators': ['#54267f', '#fff'], Rawalpindiz: ['#1d5c3a', '#fff'],
  // CPL
  'Antigua Hawksbills': ['#1f3a8a', '#fff'], 'Antigua and Barbuda Falcons': ['#c4161c', '#fff'], 'Barbados Royals': ['#e0197d', '#fff'], 'Barbados Tridents': ['#1f4e9c', '#fff'],
  'Guyana Amazon Warriors': ['#0b7a3b', '#fff'], 'Jamaica Kingsmen': ['#1c1c1c', '#f4cf3b'], 'Jamaica Tallawahs': ['#0e6b36', '#ffe04a'], 'St Kitts and Nevis Patriots': ['#b5121b', '#fff'],
  'St Lucia Kings': ['#1d5fae', '#fff'], 'St Lucia Stars': ['#1d5fae', '#fff'], 'St Lucia Zouks': ['#16a0d8', '#06222e'], 'Trinbago Knight Riders': ['#3a225d', '#f4cf6b'],
  'Trinidad & Tobago Red Steel': ['#b5121b', '#fff'],
  // SA20
  "Durban's Super Giants": ['#1f6fb5', '#fff'], 'Joburg Super Kings': ['#fdd017', '#17313a'], 'MI Cape Town': ['#004ba0', '#fff'], 'Paarl Royals': ['#e0197d', '#fff'],
  'Pretoria Capitals': ['#17479e', '#fff'], 'Sunrisers Eastern Cape': ['#f26522', '#17120f'],
  // ILT20
  'Abu Dhabi Knight Riders': ['#3a225d', '#f4cf6b'], 'Desert Vipers': ['#b3202c', '#fff'], 'Dubai Capitals': ['#17479e', '#fff'], 'Gulf Giants': ['#e4572e', '#17120f'],
  'MI Emirates': ['#004ba0', '#fff'], 'Sharjah Warriors': ['#0f6b5c', '#fff'], 'Sharjah Warriorz': ['#0f6b5c', '#fff'],
  // MLC
  'Los Angeles Knight Riders': ['#3a225d', '#f4cf6b'], 'MI New York': ['#004ba0', '#fff'], 'San Francisco Unicorns': ['#f26a21', '#17120f'], 'Seattle Orcas': ['#0e7c66', '#fff'],
  'Texas Super Kings': ['#fdd017', '#17313a'], 'Washington Freedom': ['#1c2f5e', '#fff'],
  // The Hundred
  'Birmingham Phoenix': ['#f0592a', '#17120f'], 'London Spirit': ['#1f3f7a', '#fff'], 'MI London': ['#004ba0', '#fff'], 'Manchester Originals': ['#1c1c1c', '#fff'],
  'Manchester Super Giants': ['#1f6fb5', '#fff'], 'Northern Superchargers': ['#5a2d82', '#fff'], 'Oval Invincibles': ['#0b806d', '#fff'], 'Southern Brave': ['#7dbb28', '#17313a'],
  'Sunrisers Leeds': ['#f26522', '#17120f'], 'Trent Rockets': ['#f5c800', '#17313a'], 'Welsh Fire': ['#d2232a', '#fff'],
};
export const clubColours = (name) => CLUBS[name] || null;
export const CLUB_NAMES = Object.keys(CLUBS);
