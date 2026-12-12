import { cacheLife } from "next/cache";
import { hasLocale } from "@/lib/i18n/config";
import type { GeocodeResult } from "@/lib/geocode";
import { createClient } from "@/lib/supabase/server";

const USER_AGENT =
  "VolunteerMap/1.0 (https://volunteer-map-five.vercel.app; hirnerainring@gmail.com)";

let upstreamQueue = Promise.resolve();
let lastUpstreamAt = 0;

function waitForTurn() {
  const run = upstreamQueue.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastUpstreamAt));
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    lastUpstreamAt = Date.now();
  });
  upstreamQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function asNumber(value: unknown) {
  const number = typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(number) ? number : undefined;
}

async function lookupPlace(query: string, lang: string): Promise<GeocodeResult[]> {
  "use cache";
  cacheLife("days");

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("q", query);
  url.searchParams.set("accept-language", lang);

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": USER_AGENT,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("geocode-upstream");
  }

  const payload = (await response.json()) as Array<{
    display_name?: string;
    lat?: string;
    lon?: string;
    boundingbox?: string[];
  }>;

  return payload.flatMap((item) => {
    const latitude = asNumber(item.lat);
    const longitude = asNumber(item.lon);
    const label = item.display_name?.trim();
    if (!label || latitude === undefined || longitude === undefined) return [];

    const south = asNumber(item.boundingbox?.[0]);
    const north = asNumber(item.boundingbox?.[1]);
    const west = asNumber(item.boundingbox?.[2]);
    const east = asNumber(item.boundingbox?.[3]);

    return [
      {
        label,
        latitude,
        longitude,
        ...(south !== undefined &&
        north !== undefined &&
        west !== undefined &&
        east !== undefined
          ? { south, north, west, east }
          : {}),
      },
    ];
  });
}

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").replace(/\s+/g, " ").trim();
  const langParam = url.searchParams.get("lang") ?? "de";
  const lang = hasLocale(langParam) ? langParam : "de";

  if (query.length < 2 || query.length > 160) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }

  try {
    await waitForTurn();
    const results = await lookupPlace(query, lang);
    return Response.json({ results });
  } catch {
    return Response.json({ error: "upstream" }, { status: 502 });
  }
}
