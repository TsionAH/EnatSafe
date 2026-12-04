import { CALL_OPTION_CATEGORIES } from "@/lib/demo-data";

export function CallOptionsScreen() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Call options</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          Placing a call is outside this prototype. This screen cannot open the
          phone dialer, and it does not list a phone number.
        </p>
      </div>
      <ul className="space-y-3">
        {CALL_OPTION_CATEGORIES.map((category) => (
          <li key={category} className="rounded-3xl bg-white px-5 py-4 text-sm leading-6 text-navy">
            {category}
          </li>
        ))}
      </ul>
    </div>
  );
}
