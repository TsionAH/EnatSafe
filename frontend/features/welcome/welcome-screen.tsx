import { TextLink } from "@/components/ui";

export function WelcomeScreen() {
  return (
    <div className="grid gap-6 md:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-3xl bg-navy px-6 py-8 text-white">
        <p className="text-sm font-medium text-lavender">Powered by Derash AI</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">ENATSAFE</h1>
        <p className="mt-3 text-lg text-lavender">Your voice. Your safety. Your connection.</p>
        <p className="mt-6 max-w-xl leading-7 text-white/90">
          EnatSafe is a hackathon prototype for exploring a calmer way to reach
          safety information. Derash is the assistant name. This demonstration
          uses typed commands and on-screen controls. It does not contact
          emergency services or another person.
        </p>
      </section>
      <section aria-labelledby="privacy-heading" className="rounded-3xl border border-lavender bg-white p-6">
        <h2 id="privacy-heading" className="text-xl font-semibold text-navy">
          Privacy and permissions
        </h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-6 text-ink">
          <li>Do not enter a real name, story, phone number, or address.</li>
          <li>Voice input is off. The microphone is not requested.</li>
          <li>
            Location stays off until you choose a preview. A preview remains on
            this device and is not sent.
          </li>
          <li>Contacts shown later are fictional labels, not people you know.</li>
        </ul>
        <div className="mt-6">
          <TextLink href="/home">Continue</TextLink>
        </div>
      </section>
    </div>
  );
}
