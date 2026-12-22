export const TEAM = { Ada: "admin", Alice: "user", Bob: "user" } as const;
export type Member = keyof typeof TEAM;
