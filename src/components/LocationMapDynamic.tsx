"use client";

import dynamic from "next/dynamic";

const LocationMap = dynamic(() => import("./LocationMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
      …
    </div>
  ),
});

export default function LocationMapDynamic(props: {
  latitude: number | null;
  longitude: number | null;
  south?: number;
  north?: number;
  west?: number;
  east?: number;
  markerLabel: string;
  onPick: (latitude: number, longitude: number) => void;
}) {
  return <LocationMap {...props} />;
}
