import { Context, Effect } from "effect";
import { HttpRouter, HttpServerRequest } from "effect/http";
import type { BetterAuthDatabaseHooks } from "#server/better-auth/databaseHooks.ts";
import type { HoldPoints } from "#test/app/held.ts";

export const MEMBER_HEADER = "x-story-members";

// Each request brings its own list of members, as an app's services differ from request to request; a call without a request has none.
export class Membership extends Context.Service<Membership, { readonly members: readonly string[] }>()("@shivaedev/identity/test/Membership") {}

export const outsideRequests = { members: [] };

export function requestMembers(everyone: () => readonly string[]) {
	return HttpRouter.middleware(
		(effect) =>
			Effect.flatMap(HttpServerRequest.HttpServerRequest, ({ headers }) =>
				effect.pipe(
					Effect.provideService(Membership, { members: headers[MEMBER_HEADER]?.split(",") ?? everyone() }),
					Effect.annotateLogs(headers["x-request-id"] === undefined ? {} : { requestId: headers["x-request-id"] }),
				),
			),
		{ global: true },
	);
}

export interface HookBehaviour {
	readonly broken?: string;
	readonly unannounced?: string;
}

export function membersOnly(nameOf: (userId: string) => string, holds: HoldPoints, { broken, unannounced }: HookBehaviour) {
	const admits = Effect.fn("App.admits")(function* (userId: string) {
		const name = nameOf(userId);
		if (name === broken) {
			return yield* Effect.die(new Error("The app's sign-in hook broke"));
		}
		yield* Effect.logInfo("The app's hook asks for membership").pipe(Effect.annotateLogs({ name }));
		if (!(yield* Membership).members.includes(name)) {
			return yield* Effect.fail({ code: "MEMBERS_ONLY", message: "Membership is required" });
		}
	});
	const signIn: BetterAuthDatabaseHooks<Membership> = {
		session: {
			create: {
				after: ({ userId }) =>
					nameOf(userId) === unannounced ? Effect.fail({ code: "NOTICE_FAILED", message: "The sign-in notice could not be sent" }) : Effect.void,
				before: ({ userId }) => Effect.andThen(holds.passes("the app's sign-in hook"), admits(userId)),
			},
		},
	};
	return { admits, signIn };
}
