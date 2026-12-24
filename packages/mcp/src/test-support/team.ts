// Gwen tries the app as a guest.
export const TEAM = { Ada: "admin", Alice: "user", Bob: "user", Gwen: "user" } as const;
export type Member = keyof typeof TEAM;
