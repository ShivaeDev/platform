import { Effect, Option } from "effect";
import type { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { TestRoles } from "#test/permissions.ts";

export const sessions = {
	origin: () => true,
	provider: {
		get: (headers) =>
			Effect.succeed(
				headers.authorization === "alice"
					? Option.some({ user: { email: "alice@example.test", emailVerified: true, id: "alice", name: "Alice", role: "operator" } })
					: Option.none(),
			),
	},
	roles: TestRoles,
} satisfies SessionPolicy["Service"];
