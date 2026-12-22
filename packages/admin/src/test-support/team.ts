// The roles are those of Access: Ada the owner may do everything, Otto reads jobs and tasks, Audrey reads users, Bob reads nothing here.
export const TEAM = { Ada: "owner", Audrey: "auditor", Bob: "user", Otto: "operator" } as const;
export type Member = keyof typeof TEAM;
export type Person = Member | "the visitor";

export function isMember(name: string): name is Member {
	return Object.hasOwn(TEAM, name);
}
