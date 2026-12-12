"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const pinIcon = L.divIcon({
  className: "vm-pin",
  iconSize: [32, 40],
  iconAnchor: [16, 38],
  html: `<span class="vm-pin-shape" style="--pin:#0f766e"><span class="vm-pin-dot"></span></span>`,
});

export default function LocationMap({
  latitude,
  longitude,
  south,
  north,
  west,
  east,
  markerLabel,
  onPick,
}: {
  latitude: number | null;
  longitude: number | null;
  south?: number;
  north?: number;
  west?: number;
  east?: number;
  markerLabel: string;
  onPick: (latitude: number, longitude: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const node = container as HTMLDivElement & { _leaflet_id?: number };
    if (node._leaflet_id) {
      delete node._leaflet_id;
    }

    const map = L.map(container, {
      center: [20, 0],
      zoom: 2,
      scrollWheelZoom: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      onPickRef.current(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;
    requestAnimationFrame(() => map.invalidateSize());

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      if (node._leaflet_id) {
        delete node._leaflet_id;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || latitude === null || longitude === null) return;

    const point = L.latLng(latitude, longitude);
    if (!markerRef.current) {
      const marker = L.marker(point, {
        icon: pinIcon,
        draggable: true,
        title: markerLabel,
        alt: markerLabel,
        keyboard: true,
      }).addTo(map);
      marker.on("dragend", () => {
        const next = marker.getLatLng();
        onPickRef.current(next.lat, next.lng);
      });
      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(point);
    }

    const hasBounds =
      south !== undefined &&
      north !== undefined &&
      west !== undefined &&
      east !== undefined &&
      north - south < 40 &&
      Math.abs(east - west) < 40;

    if (hasBounds) {
      map.fitBounds(
        [
          [south, west],
          [north, east],
        ],
        { padding: [24, 24], maxZoom: 14 },
      );
    } else {
      map.setView(point, Math.max(map.getZoom(), 12));
    }
  }, [latitude, longitude, south, north, west, east, markerLabel]);

  return <div ref={containerRef} className="h-full w-full" />;
}
