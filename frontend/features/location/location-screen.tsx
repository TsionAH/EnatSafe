import { LocationPanel } from "@/features/location/location-panel";

export function LocationScreen() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Location</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          A location preview is optional. The browser is asked only if you
          choose that control. Coordinates are not saved and are not sent.
        </p>
      </div>
      <LocationPanel />
    </div>
  );
}
