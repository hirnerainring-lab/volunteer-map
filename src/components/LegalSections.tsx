type Section = {
  heading: string;
  body?: string;
  items?: string[];
};

export function LegalSections({ sections }: { sections: Section[] }) {
  return (
    <>
      {sections.map((section) => (
        <section key={section.heading}>
          <h2 className="text-lg font-semibold text-slate-900">{section.heading}</h2>
          {section.body ? <p className="mt-2">{section.body}</p> : null}
          {section.items ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </>
  );
}
