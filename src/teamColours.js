// The colours each side plays in or flies, for the trim on a player's page (like the bands on a cricket jumper).
const COLOURS = {
  India: ['#ff9933', '#ffffff', '#1a9a3c'], Australia: ['#ffcd00', '#00843d', '#ffcd00'], England: ['#ffffff', '#ce1126', '#ffffff'],
  Pakistan: ['#ffffff', '#0b8a45', '#ffffff'], 'New Zealand': ['#0b0b0b', '#ffffff', '#0b0b0b'], 'South Africa': ['#ffb81c', '#007a4d', '#ffb81c'],
  'Sri Lanka': ['#ffb700', '#8d153a', '#ffb700'], Bangladesh: ['#f42a41', '#006a4e', '#f42a41'], 'West Indies': ['#f5c518', '#7b0041', '#2e8b57'],
  Zimbabwe: ['#ffd200', '#d40000', '#319208'], Afghanistan: ['#d32011', '#ffffff', '#007a36'], Ireland: ['#169b62', '#ffffff', '#ff883e'],
  Scotland: ['#ffffff', '#0065bf', '#ffffff'], Netherlands: ['#ff7f1f', '#ffffff', '#2a5fb0'],
};
export const teamColours = (name) => COLOURS[String(name || '').replace(/ Women$/, '')] || ['#e5484d', '#ffffff', '#e5484d'];
