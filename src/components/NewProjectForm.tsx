"use client";

import Link from "next/link";
import { useActionState, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import { LocationPicker } from "@/components/LocationPicker";
import { createProject, type ProjectFormState } from "@/lib/actions/projects";
import { isLatitude, isLongitude } from "@/lib/geocode";
import { localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export type ProjectTitleSuggestion = {
  id: string;
  title: string;
  city_or_region: string;
  country: string;
};

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
      />
    </label>
  );
}

function placeOf(project: ProjectTitleSuggestion) {
  return [project.city_or_region, project.country].filter(Boolean).join(", ");
}

export function NewProjectForm({
  locale,
  dict,
  countries,
  suggestions,
}: {
  locale: Locale;
  dict: Dictionary["newProject"];
  countries: string[];
  suggestions: ProjectTitleSuggestion[];
}) {
  const [state, action, pending] = useActionState(
    createProject,
    null as ProjectFormState,
  );
  const [title, setTitle] = useState("");
  const [titleOpen, setTitleOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [placeLabel, setPlaceLabel] = useState("");
  const [locationError, setLocationError] = useState("");

  const matches = useMemo(() => {
    const query = title.trim().toLowerCase();
    if (!query) return [];

    return suggestions
      .filter((project) => project.title.toLowerCase().includes(query))
      .sort((left, right) => {
        const leftStarts = left.title.toLowerCase().startsWith(query) ? 0 : 1;
        const rightStarts = right.title.toLowerCase().startsWith(query) ? 0 : 1;
        return leftStarts - rightStarts || left.title.localeCompare(right.title, locale);
      })
      .slice(0, 8);
  }, [locale, suggestions, title]);

  const exactMatch = suggestions.find(
    (project) => project.title.trim().toLowerCase() === title.trim().toLowerCase(),
  );

  function chooseSuggestion(project: ProjectTitleSuggestion) {
    setTitle(project.title);
    setTitleOpen(false);
    setActiveIndex(0);
  }

  function onTitleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!titleOpen || matches.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % matches.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + matches.length) % matches.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseSuggestion(matches[activeIndex] ?? matches[0]);
    } else if (event.key === "Escape") {
      setTitleOpen(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (exactMatch) {
      event.preventDefault();
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (latitude === "" || longitude === "" || !isLatitude(lat) || !isLongitude(lng)) {
      event.preventDefault();
      setLocationError(dict.needLocation);
      return;
    }
    setLocationError("");
  }

  return (
    <form
      action={action}
      onSubmit={onSubmit}
      className="max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <input type="hidden" name="lang" value={locale} />
      <div>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.titleLabel}</span>
          <input
            name="title"
            required
            autoComplete="off"
            role="combobox"
            aria-expanded={titleOpen && matches.length > 0}
            aria-controls="project-title-suggestions"
            aria-autocomplete="list"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              setTitleOpen(true);
              setActiveIndex(0);
            }}
            onFocus={() => setTitleOpen(true)}
            onBlur={() => setTitleOpen(false)}
            onKeyDown={onTitleKeyDown}
            className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </label>
        {titleOpen && matches.length > 0 ? (
          <ul
            id="project-title-suggestions"
            role="listbox"
            aria-label={dict.titleSuggestions}
            className="mt-1 max-h-64 w-full overflow-auto rounded-md border border-slate-200 bg-white py-1 shadow-sm"
            onMouseDown={(event) => event.preventDefault()}
          >
            {matches.map((project, index) => (
              <li key={project.id} role="option" aria-selected={index === activeIndex}>
                <button
                  type="button"
                  className={`block w-full px-3 py-2 text-left text-sm ${
                    index === activeIndex ? "bg-emerald-50" : "hover:bg-slate-50"
                  }`}
                  onClick={() => chooseSuggestion(project)}
                >
                  <span className="block font-medium text-slate-900">{project.title}</span>
                  {placeOf(project) ? (
                    <span className="block text-slate-500">{placeOf(project)}</span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {exactMatch ? (
          <p className="mt-2 text-sm text-red-700">
            {dict.existingProject}{" "}
            <Link
              href={localePath(locale, `/projects/${exactMatch.id}`)}
              className="font-medium text-red-700 underline hover:text-red-800"
            >
              {dict.openProject}
            </Link>
          </p>
        ) : null}
      </div>
      <Field label={dict.category} name="category" placeholder={dict.categoryPlaceholder} />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-slate-700">{dict.description}</span>
        <textarea
          name="description"
          rows={4}
          className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={dict.city} name="city_or_region" value={city} onChange={setCity} />
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">{dict.country}</span>
          <select
            name="country"
            required
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          >
            <option value="">{dict.countryPlaceholder}</option>
            {countries.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <LocationPicker
        locale={locale}
        dict={dict}
        city={city}
        country={country}
        latitude={latitude}
        longitude={longitude}
        placeLabel={placeLabel}
        onLocation={(next) => {
          setLatitude(next.latitude);
          setLongitude(next.longitude);
          setPlaceLabel(next.label);
          setLocationError("");
        }}
      />
      {locationError ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{locationError}</p>
      ) : null}
      {state?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending || Boolean(exactMatch)}
        className={`rounded-md px-4 py-2 font-medium text-white ${
          exactMatch
            ? "cursor-not-allowed bg-slate-400"
            : "bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60"
        }`}
      >
        {pending ? dict.saving : dict.submit}
      </button>
    </form>
  );
}
