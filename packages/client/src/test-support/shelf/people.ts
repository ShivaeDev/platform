import type { VerifiedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { ReadLoans } from "#test/shelf/ReadLoans.ts";

export type Person = "Ada" | "Bob";

export function sessionOf(name: Person | "Guest", keepsLoans: boolean): VerifiedSession {
	return {
		session: { expiresAt: new Date(8.64e15), id: `${name}'s session` },
		user: { email: `${name}@app.test`, emailVerified: true, id: name, name, permissions: keepsLoans ? [ReadLoans.any] : [] },
	};
}
