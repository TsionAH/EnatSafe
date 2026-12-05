/**
 * Synthetic EnatSafe demo-site coordinates for hackathon simulation only.
 * Not a verified venue, police station, or survivor location.
 * Docs did not define a real demo venue; these values are intentionally
 * labeled SAMPLE/DEMO and are the only coordinates the backend will accept.
 */
export const DEMO_SITE_LOCATION = {
  siteId: "enatsafe-demo-site-synthetic",
  label: "DEMO LOCATION — synthetic EnatSafe demo site (not a real address)",
  latitude: 12.345678,
  longitude: 98.765432,
  isSynthetic: true as const,
};

export function isDemoSiteCoordinate(
  latitude: number,
  longitude: number,
  epsilon = 0.000001,
): boolean {
  return (
    Math.abs(latitude - DEMO_SITE_LOCATION.latitude) <= epsilon &&
    Math.abs(longitude - DEMO_SITE_LOCATION.longitude) <= epsilon
  );
}
