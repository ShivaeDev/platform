import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { Access } from "#test/Access.ts";

// What the app remembers of somebody in the team who has signed in.
export function rememberedSession(name: string, sessionId: string, role: typeof Access.Role.Type): RememberedSession {
	return {
		session: { expiresAt: new Date(8.64e15), id: sessionId },
		user: { email: `${name.toLowerCase()}@app.test`, emailVerified: true, id: name.toLowerCase(), name, permissions: Access.grants(role) },
	};
}
