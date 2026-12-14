export const PLATFORMS = ["android", "ios"] as const;

export type Platform = (typeof PLATFORMS)[number];
