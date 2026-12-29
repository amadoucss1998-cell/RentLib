// Middle of each community, read off OpenStreetMap by eye. Pins show the area, never the house.
export const AREA_POINTS = {
  'Sinkor': [6.2914, -10.7774], 'Old Road': [6.292, -10.762], 'Airfield': [6.2845, -10.762], 'Fiamah': [6.2925, -10.77],
  'Congo Town': [6.2687, -10.7333], 'Paynesville': [6.2725, -10.6951], 'ELWA': [6.2648, -10.704], 'Rehab': [6.241, -10.689],
  'Mamba Point': [6.3189, -10.8154], 'Central Monrovia': [6.3159, -10.8075], 'Capitol Hill': [6.3041, -10.798], 'Jallah Town': [6.302, -10.793],
  'Bushrod Island': [6.3415, -10.7916], 'Logan Town': [6.354, -10.7825], 'New Kru Town': [6.3715, -10.7904], 'Duala': [6.3747, -10.7871],
  'Gardnersville': [6.3367, -10.7384], 'Barnersville': [6.3668, -10.7335], 'Brewerville': [6.4234, -10.7839], 'Virginia': [6.4044, -10.7847],
  'Johnsonville': [6.3533, -10.6999], 'Caldwell': [6.3922, -10.7343], 'Red Light': [6.2933, -10.6898], 'Duport Road': [6.2636, -10.6651],
  'Somalia Drive': [6.308, -10.7204],
}
const byLower = Object.fromEntries(Object.entries(AREA_POINTS).map(([k, v]) => [k.toLowerCase(), v]))
export const areaPoint = (area) => byLower[String(area || '').trim().toLowerCase()] || null
