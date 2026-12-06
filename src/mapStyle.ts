// Google Maps dark style from the design tokens (Android). iOS Apple Maps ignores it.
export const mapStyle = [
  { elementType: 'geometry', stylers: [{ color: '#0E1729' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6E7C96' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0B1220' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#26324D' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1A2540' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#243152' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#0E1729' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#070D1A' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3B4A68' }] },
];
