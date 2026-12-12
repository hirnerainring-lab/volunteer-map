export type GeocodeResult = {
  label: string;
  latitude: number;
  longitude: number;
  south?: number;
  north?: number;
  west?: number;
  east?: number;
};

export function isLatitude(value: number) {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isLongitude(value: number) {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}
