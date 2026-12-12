"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatStay } from "@/lib/dates";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Project } from "@/lib/types";

type MapCopy = Dictionary["map"];

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function popupHtml(project: Project, locale: Locale, copy: MapCopy) {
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
    <span style="display:inline-block;background:#ecfdf5;color:#047857;border-radius:4px;padding:2px 8px;font-size:11px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase">${escapeHtml(project.category || copy.projectFallback)}</span>
    <h3 style="margin:4px 0 0;font-size:16px">${escapeHtml(project.title)}</h3>
    <p style="margin:0 0 8px;font-size:12px;color:#475569">${escapeHtml(place)}</p>
    ${volunteers}
    <a href="${localePath(locale, `/projects/${encodeURIComponent(project.id)}`)}" style="display:block;margin-top:12px;background:#0f172a;color:#fff;text-align:center;border-radius:4px;padding:6px 12px;font-size:12px;text-decoration:none">${escapeHtml(copy.viewProject)}</a>
  </div>`;
}

function placeMarkers(
  group: L.LayerGroup,
  projects: Project[],
  locale: Locale,
  copy: MapCopy,
) {
  group.clearLayers();
  for (const project of projects) {
    if (!Number.isFinite(project.latitude) || !Number.isFinite(project.longitude)) {
      continue;
    }
    L.marker([project.latitude, project.longitude], { icon: markerIcon })
      .bindPopup(popupHtml(project, locale, copy))
      .addTo(group);
  }
}

export default function WorldMap({
  projects,
  locale,
  copy,
}: {
  projects: Project[];
  locale: Locale;
  copy: MapCopy;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const projectsRef = useRef(projects);
  const localeRef = useRef(locale);
  const copyRef = useRef(copy);
  projectsRef.current = projects;
  localeRef.current = locale;
  copyRef.current = copy;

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
    placeMarkers(markers, projectsRef.current, localeRef.current, copyRef.current);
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
    placeMarkers(markersRef.current, projects, locale, copy);
  }, [projects, locale, copy]);

  return (
    <div className="z-0 h-[38vh] w-full overflow-hidden rounded-xl border border-slate-200 shadow-md md:h-[70vh]">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
