// Geolocation helpers — wraps the browser Geolocation API into promises and watchers.

export type Coords = { lat: number; lng: number; accuracy: number };

export function getCurrentPosition(): Promise<Coords> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation is not supported on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => reject(new Error(e.message || "Could not get location.")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  });
}

export function watchPosition(cb: (c: Coords) => void, onError?: (e: Error) => void): () => void {
  if (!("geolocation" in navigator)) {
    onError?.(new Error("Geolocation not supported."));
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    (p) => cb({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
    (e) => onError?.(new Error(e.message)),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

export const mapsLink = (lat: number, lng: number) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

// OpenStreetMap embed (no API key required)
export const osmEmbed = (lat: number, lng: number, zoom = 16) => {
  const d = 0.005;
  const bbox = `${lng - d},${lat - d},${lng + d},${lat + d}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
};
