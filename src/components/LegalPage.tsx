export function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight">{title}</h1>
      <div className="space-y-5 text-sm leading-7 text-slate-700">{children}</div>
    </main>
  );
}
