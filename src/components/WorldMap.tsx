"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { translateCategory } from "@/lib/categories";
import { formatStay } from "@/lib/dates";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Project } from "@/lib/types";

type MapCopy = Dictionary["map"];
type MarkerTone = "current" | "alumni" | "neutral";

const markerColors: Record<MarkerTone, string> = {
  current: "#059669",
  alumni: "#c2410c",
  neutral: "#0f766e",
};

function markerTone(project: Project, detailsVisible: boolean): MarkerTone {
  if (!detailsVisible) return "neutral";
  const volunteers = project.volunteers ?? [];
  if (volunteers.some((volunteer) => volunteer.status !== "alumni")) return "current";
  if (volunteers.length > 0) return "alumni";
  return "neutral";
}

function createMarkerIcon(tone: MarkerTone) {
  return L.divIcon({
    className: "vm-pin",
    iconSize: [32, 40],
    iconAnchor: [16, 38],
    popupAnchor: [0, -34],
    html: `<span class="vm-pin-shape" style="--pin:${markerColors[tone]}"><span class="vm-pin-dot"></span></span>`,
  });
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function popupHtml(
  project: Project,
  locale: Locale,
  copy: MapCopy,
  detailsVisible: boolean,
) {
  if (!detailsVisible) {
    return `<div style="min-width:180px">
      <p style="margin:0 0 12px;font-size:13px;color:#334155">${escapeHtml(copy.detailsLocked)}</p>
      <a href="${localePath(locale, "/login")}" style="display:block;background:#0f172a;color:#fff;text-align:center;border-radius:4px;padding:6px 12px;font-size:12px;text-decoration:none">${escapeHtml(copy.signInForDetails)}</a>
    </div>`;
  }

  const place = [project.city_or_region, project.country].filter(Boolean).join(", ");
  const volunteers =
    project.volunteers && project.volunteers.length > 0
      ? `<div style="margin-top:8px;border-top:1px solid #e2e8f0;padding-top:8px;font-size:12px">
          <p style="margin:0 0 4px;font-weight:600">${escapeHtml(copy.volunteers)}</p>
          <ul style="margin:0;padding:0;list-style:none">
            ${project.volunteers
              .map(
                (volunteer) => {
                  const stay = formatStay(volunteer.start_date, volunteer.end_date, locale, copy);
                  const status = volunteer.status === "active" ? copy.active : copy.alumni;
                  const details = volunteer.contact_public
                    ? [
                        volunteer.organization ? `${copy.host} ${volunteer.organization}` : "",
                        volunteer.email ?? "",
                        volunteer.phone ?? "",
                      ]
                        .filter(Boolean)
                        .map((item) => escapeHtml(item))
                        .join(" · ")
                    : "";
                  return `<li style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;gap:8px"><span>${escapeHtml(volunteer.full_name)}</span><span style="color:#64748b">${escapeHtml(status)}${stay ? ` · ${escapeHtml(stay)}` : ""}</span></div>${details ? `<div style="color:#475569;margin-top:2px">${details}</div>` : ""}</li>`;
                },
              )
              .join("")}
          </ul>
        </div>`
      : "";

  return `<div style="min-width:200px">
    <span style="display:inline-block;background:#ecfdf5;color:#047857;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase">${escapeHtml(translateCategory(project.category, locale) || copy.projectFallback)}</span>
    <h3 style="margin:4px 0 0;font-size:16px">${escapeHtml(project.title)}</h3>
    <p style="margin:0 0 8px;font-size:12px;color:#475569">${escapeHtml(place)}</p>
    ${volunteers}
    ${
      project.ratingCount
        ? `<p style="margin:8px 0 0;font-size:12px;color:#475569">${escapeHtml(copy.rating)} ${project.ratingAverage?.toFixed(1)} · ${project.ratingCount}</p>`
        : ""
    }
    <a href="${localePath(locale, `/projects/${encodeURIComponent(project.id)}`)}" style="display:block;margin-top:12px;background:#0f172a;color:#fff;text-align:center;border-radius:4px;padding:6px 12px;font-size:12px;text-decoration:none">${escapeHtml(copy.viewProject)}</a>
  </div>`;
}

function placeMarkers(
  group: L.LayerGroup,
  projects: Project[],
  locale: Locale,
  copy: MapCopy,
  detailsVisible: boolean,
) {
  group.clearLayers();
  for (const project of projects) {
    if (!Number.isFinite(project.latitude) || !Number.isFinite(project.longitude)) {
      continue;
    }
    const tone = markerTone(project, detailsVisible);
    const statusLabel =
      tone === "current"
        ? copy.legendCurrent
        : tone === "alumni"
          ? copy.legendAlumni
          : copy.projectFallback;
    const projectName = detailsVisible ? project.title.trim() : "";
    const label = projectName || statusLabel;
    const marker = L.marker([project.latitude, project.longitude], {
      icon: createMarkerIcon(tone),
      title: label,
      alt: label,
      keyboard: true,
    });
    if (projectName) {
      marker.bindTooltip(escapeHtml(projectName), {
        direction: "top",
        offset: [0, -34],
        opacity: 0.96,
      });
    }
    marker.bindPopup(popupHtml(project, locale, copy, detailsVisible)).addTo(group);
  }
}

export default function WorldMap({
  projects,
  locale,
  copy,
  detailsVisible,
}: {
  projects: Project[];
  locale: Locale;
  copy: MapCopy;
  detailsVisible: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const projectsRef = useRef(projects);
  const localeRef = useRef(locale);
  const copyRef = useRef(copy);
  const detailsVisibleRef = useRef(detailsVisible);
  projectsRef.current = projects;
  localeRef.current = locale;
  copyRef.current = copy;
  detailsVisibleRef.current = detailsVisible;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const node = container as HTMLDivElement & { _leaflet_id?: number };
    if (node._leaflet_id) {
      delete node._leaflet_id;
    }

    const map = L.map(container, {
      center: [7.9465, -1.0232],
      zoom: 3,
      scrollWheelZoom: true,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const markers = L.layerGroup().addTo(map);
    placeMarkers(
      markers,
      projectsRef.current,
      localeRef.current,
      copyRef.current,
      detailsVisibleRef.current,
    );
    mapRef.current = map;
    markersRef.current = markers;
    requestAnimationFrame(() => map.invalidateSize());

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
      if (node._leaflet_id) {
        delete node._leaflet_id;
      }
    };
  }, []);

  useEffect(() => {
    if (!markersRef.current) return;
    placeMarkers(markersRef.current, projects, locale, copy, detailsVisible);
  }, [projects, locale, copy, detailsVisible]);

  return (
    <div className="space-y-2">
      {detailsVisible ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
            {copy.legendCurrent}
          </li>
          <li className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-orange-700" aria-hidden="true" />
            {copy.legendAlumni}
          </li>
        </ul>
      ) : null}
      <div className="z-0 h-[38vh] w-full overflow-hidden rounded-xl border border-slate-200 shadow-md md:h-[70vh]">
        <div ref={containerRef} className="h-full w-full" />
      </div>
    </div>
  );
}
