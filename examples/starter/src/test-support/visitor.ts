import { Effect } from "effect";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import type { AppAccess } from "#AppAccess.ts";
import { AppAuth } from "#server/AppAuth.ts";
import type { RunningHost } from "#test-support/host.ts";

export const signedInVisitor = Effect.fn("AppStory.signedInVisitor")(function* (
	host: RunningHost,
	name: string,
	role?: typeof AppAccess.Role.Type,
) {
	const { cookies, user } = yield* mintUser(AppAuth, host, name, { role });
	const visitor = yield* httpVisitor(host.baseUrl);
	yield* visitor.seedCookies(cookies);
	return { ...visitor, user };
});
