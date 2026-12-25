import { useEffect, useState } from 'react';

// Latitude/longitude bounds in south, west, north, east order.
export type MapBounds = [number, number, number, number];
const key = (userId: string) => 'emaar:map-update:' + userId;

export function notifyMapUpdate(userId: string, bounds: MapBounds) {
  // Retain the next viewport when navigating to the map in this tab.
  sessionStorage.setItem(key(userId), JSON.stringify(bounds));
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(key(userId));
    channel.postMessage(bounds);
    channel.close();
  }
}

export function useMapBounds(userId?: string) {
  const [bounds, setBounds] = useState<MapBounds>();
  useEffect(() => {
    if (!userId) return;
    const name = key(userId);
    const pending = sessionStorage.getItem(name);
    if (pending) {
      sessionStorage.removeItem(name);
      setBounds(JSON.parse(pending));
    }
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(name);
    channel.onmessage = event => setBounds(event.data);
    return () => channel.close();
  }, [userId]);
  return bounds;
}
