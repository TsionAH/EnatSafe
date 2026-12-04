import { SUPPORT_CATEGORIES } from "@/lib/demo-data";

export function SupportScreen() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Support directory</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          These are demonstration categories. No organization has been
          independently verified for this prototype, so none is listed. Phone
          numbers are not shown.
        </p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {SUPPORT_CATEGORIES.map((category) => (
          <li key={category.id} className="rounded-3xl border border-lavender bg-white p-5">
            <h2 className="text-lg font-semibold text-navy">{category.title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink">{category.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
