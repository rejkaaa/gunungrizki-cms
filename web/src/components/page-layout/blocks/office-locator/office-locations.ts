export type OfficeLocationData = {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  hours: string;
  whatsapp: string;
};

function coordinate(value: unknown, min: number, max: number): number | null {
  if (value === undefined || value === null || (typeof value === "string" && !value.trim())) return null;
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string"
      ? Number(value.trim())
      : NaN;
  return Number.isFinite(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

export function normalizeOfficeLocations(value: unknown): OfficeLocationData[] {
  if (!Array.isArray(value)) return [];

  return value
    .slice(0, 5)
    .flatMap((value, index) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) return [];
      const item = value as Record<string, unknown>;
      const name = typeof item.name === "string" ? item.name.trim() : "";
      const address = typeof item.address === "string" ? item.address.trim() : "";
      if (!name || !address) return [];
      const latitude = coordinate(item.latitude, -90, 90);
      const longitude = coordinate(item.longitude, -180, 180);
      const hasCoordinates = latitude !== null && longitude !== null;

      return [{
        id: typeof item.id === "string" && item.id ? item.id : `office-${index + 1}`,
        name,
        address,
        latitude: hasCoordinates ? latitude : null,
        longitude: hasCoordinates ? longitude : null,
        hours: typeof item.hours === "string" ? item.hours.trim() : "",
        whatsapp: typeof item.whatsapp === "string" ? item.whatsapp : "",
      }];
    });
}
