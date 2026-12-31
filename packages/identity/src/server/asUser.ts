import type { SessionUserValue } from "#identity.ts";
import { asCaller } from "#server/session.ts";

// Runs an app's own work as somebody whom no request brought in, such as a guest whose first data it makes.
export function asUser(user: SessionUserValue) {
	return asCaller({ user });
}
