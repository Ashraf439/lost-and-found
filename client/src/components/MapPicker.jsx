import { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';

function MapClick({ onPick }) {
  useMapEvents({
    click(event) {
      onPick({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    }
  });
  return null;
}

function MapPosition({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) {
      map.flyTo([position.latitude, position.longitude], Math.max(map.getZoom(), 15));
    }
  }, [map, position]);
  return null;
}

export default function MapPicker({ position, onChange }) {
  const [center] = useState([20, 0]);

  function useBrowserLocation() {
    if (!navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onChange({ latitude: coords.latitude, longitude: coords.longitude }),
      () => {},
      { timeout: 10000 }
    );
  }

  return (
    <div className="map-picker-wrap">
      <MapContainer center={position ? [position.latitude, position.longitude] : center} zoom={position ? 15 : 2} scrollWheelZoom className="map-picker">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClick onPick={onChange} />
        <MapPosition position={position} />
        {position && <CircleMarker center={[position.latitude, position.longitude]} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: '#63856c', fillOpacity: 1 }} />}
      </MapContainer>
      <button className="map-location-button" type="button" onClick={useBrowserLocation}>Use my location</button>
      <p className="map-hint">{position ? `Pin selected · ${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}` : 'Click the map to place a pin at the location.'}</p>
    </div>
  );
}
