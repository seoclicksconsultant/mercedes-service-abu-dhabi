import { BIZ } from './business';

// Workshop position and Google place ID, from alzaabiautocare.com.
export const WORKSHOP = { lat: 24.3496036, lon: 54.5008938, placeId: 'ChIJfbZ7CPVBXj4RzIodQIyGIV4' };

// Area centres and driving distance to the workshop: OpenStreetMap data, routed with OSRM (2 December 2026).
const rows: [name: string, lat: number, lon: number, km: number, min: number][] = [
  ['Musaffah', 24.3658, 54.4957, 3, 5],
  ['Mohamed Bin Zayed City', 24.3404, 54.5516, 7, 9],
  ['Khalifa City', 24.4201, 54.575, 16, 17],
  ['Shakhbout City', 24.3595, 54.6323, 19, 20],
  ['Rabdan', 24.4329, 54.4308, 20, 17],
  ['Al Reem Island', 24.4954, 54.4052, 30, 27],
  ['Yas Island', 24.4864, 54.6091, 33, 29],
  ['Abu Dhabi', 24.4775, 54.3267, 33, 28],
  ['Al Wathbah', 24.208, 54.7041, 34, 33],
  ['Madinat Al Riyad', 24.3526, 54.76, 38, 33],
  ['Saadiyat Island', 24.546, 54.4437, 41, 37],
];
const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const KM = 111.2, cos = Math.cos((WORKSHOP.lat * Math.PI) / 180);

export const AREA_MAP = rows.map(([name, lat, lon, km, min]) => {
  const dx = (lon - WORKSHOP.lon) * KM * cos, dy = (lat - WORKSHOP.lat) * KM;
  const bearing = (Math.atan2(dx, dy) * 180) / Math.PI;
  return {
    name, km, min, dx, dy,
    side: POINTS[Math.round(((bearing + 360) % 360) / 45) % 8],
    directions: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${name}, Abu Dhabi, UAE`)}&destination=${encodeURIComponent(`${BIZ.operator}, ${BIZ.address}`)}&destination_place_id=${WORKSHOP.placeId}&travelmode=driving`,
  };
});
