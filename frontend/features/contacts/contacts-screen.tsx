import { DEMO_CONTACTS } from "@/lib/demo-data";

export function ContactsScreen() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Trusted contacts</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          These labels are fictional and exist only for the demonstration. They
          are not real people. No phone number, email address, or message is
          collected or sent.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {DEMO_CONTACTS.map((contact) => (
          <li key={contact.id} className="rounded-3xl border border-lavender bg-white p-5">
            <h2 className="text-lg font-semibold text-navy">{contact.displayName}</h2>
            <p className="mt-1 text-sm text-ink">Relationship: {contact.relationship}</p>
            <p className="mt-3 text-sm text-purple">Fictional demonstration label</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
