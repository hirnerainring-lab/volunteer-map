"use client";

import { useState } from "react";
import LocationMapDynamic from "@/components/LocationMapDynamic";
import { isLatitude, isLongitude, type GeocodeResult } from "@/lib/geocode";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

function roundCoordinate(value: number) {
  return value.toFixed(6);
}

export function LocationPicker({
  locale,
  dict,
  city,
  country,
  latitude,
  longitude,
  placeLabel,
  onLocation,
}: {
  locale: Locale;
  dict: Dictionary["newProject"];
  city: string;
  country: string;
  latitude: string;
  longitude: string;
  placeLabel: string;
  onLocation: (next: {
    latitude: string;
    longitude: string;
    label: string;
    bounds?: Pick<GeocodeResult, "south" | "north" | "west" | "east">;
  }) => void;
}) {
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [bounds, setBounds] = useState<Pick<GeocodeResult, "south" | "north" | "west" | "east">>();

  const lat = Number(latitude);
  const lng = Number(longitude);
  const hasPoint = latitude !== "" && longitude !== "" && isLatitude(lat) && isLongitude(lng);

  function applyPoint(nextLat: number, nextLng: number, label: string) {
    setBounds(undefined);
    setResults([]);
    setError("");
    onLocation({
      latitude: roundCoordinate(nextLat),
      longitude: roundCoordinate(nextLng),
      label,
    });
  }

  async function searchPlace() {
    const query = [city, country].map((part) => part.trim()).filter(Boolean).join(", ");
    if (query.length < 2) {
      setError(dict.needPlace);
      setResults([]);
      return;
    }

    setSearching(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch(
        `/api/geocode?q=${encodeURIComponent(query)}&lang=${encodeURIComponent(locale)}`,
      );
      if (!response.ok) {
        setError(dict.searchFailed);
        return;
      }
      const payload = (await response.json()) as { results?: GeocodeResult[] };
      const found = payload.results ?? [];
      if (found.length === 0) {
        setError(dict.noResults);
        return;
      }
      if (found.length === 1) {
        chooseResult(found[0]);
        return;
      }
      setResults(found);
    } catch {
      setError(dict.searchFailed);
    } finally {
      setSearching(false);
    }
  }

  function chooseResult(result: GeocodeResult) {
    const nextBounds =
      result.south !== undefined &&
      result.north !== undefined &&
      result.west !== undefined &&
      result.east !== undefined
        ? {
            south: result.south,
            north: result.north,
            west: result.west,
            east: result.east,
          }
        : undefined;
    setBounds(nextBounds);
    setResults([]);
    setError("");
    onLocation({
      latitude: roundCoordinate(result.latitude),
      longitude: roundCoordinate(result.longitude),
      label: result.label,
      bounds: nextBounds,
    });
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError(dict.locationDenied);
      return;
    }

    setLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        applyPoint(position.coords.latitude, position.coords.longitude, dict.currentLocation);
      },
      () => {
        setLocating(false);
        setError(dict.locationDenied);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function updateManual(nextLatitude: string, nextLongitude: string) {
    const parsedLat = Number(nextLatitude);
    const parsedLng = Number(nextLongitude);
    if (
      nextLatitude.trim() !== "" &&
      nextLongitude.trim() !== "" &&
      isLatitude(parsedLat) &&
      isLongitude(parsedLng)
    ) {
      applyPoint(parsedLat, parsedLng, dict.mapPoint);
      return;
    }
    onLocation({
      latitude: nextLatitude,
      longitude: nextLongitude,
      label: placeLabel,
    });
  }

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium text-slate-700">{dict.location}</legend>
      <p className="text-sm text-slate-600">{dict.locationHint}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={searchPlace}
          disabled={searching}
          className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {searching ? dict.searching : dict.searchPlace}
        </button>
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          {locating ? dict.locating : dict.useLocation}
        </button>
      </div>
      {results.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">{dict.results}</p>
          <ul className="space-y-2">
            {results.map((result) => (
              <li key={`${result.latitude},${result.longitude},${result.label}`}>
                <button
                  type="button"
                  onClick={() => chooseResult(result)}
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-left text-sm text-slate-700 hover:border-emerald-500 hover:bg-emerald-50"
                >
                  {result.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="h-72 overflow-hidden rounded-xl border border-slate-200">
        <LocationMapDynamic
          latitude={hasPoint ? lat : null}
          longitude={hasPoint ? lng : null}
          south={bounds?.south}
          north={bounds?.north}
          west={bounds?.west}
          east={bounds?.east}
          markerLabel={dict.mapPoint}
          onPick={(nextLat, nextLng) => applyPoint(nextLat, nextLng, dict.mapPoint)}
        />
      </div>
      <p className="text-sm text-slate-600">
        {hasPoint ? (
          <>
            {dict.selected}: {placeLabel || dict.mapPoint}
            <span className="mt-1 block text-slate-500">
              {dict.latitude} {latitude}, {dict.longitude} {longitude}
            </span>
          </>
        ) : (
          dict.noPoint
        )}
      </p>
      <p className="text-xs text-slate-500">
        {dict.searchAttribution}{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          className="text-emerald-700 hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          OpenStreetMap
        </a>
        .
      </p>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}
      <details className="rounded-md border border-slate-200 px-3 py-2">
        <summary className="cursor-pointer text-sm font-medium text-slate-700">
          {dict.adjustCoordinates}
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{dict.latitude}</span>
            <input
              type="number"
              step="any"
              value={latitude}
              onChange={(event) => updateManual(event.target.value, longitude)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{dict.longitude}</span>
            <input
              type="number"
              step="any"
              value={longitude}
              onChange={(event) => updateManual(latitude, event.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </label>
        </div>
      </details>
      <input type="hidden" name="latitude" value={latitude} />
      <input type="hidden" name="longitude" value={longitude} />
    </fieldset>
  );
}
