import { Effect, Predicate, Result } from "effect";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { errorWords } from "@shivaedev/test-story/server/answers.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { userProfiles } from "#server/better-auth/userProfiles.ts";
import type { AdminHost } from "#test/auth/adminHost.ts";

export function profileVerbs(host: AdminHost, story: { tell: (line: string) => void }) {
	let lookup:
		| { readonly logs: unknown[]; readonly queries: unknown[]; readonly result: Result.Result<readonly { readonly name: string }[], unknown> }
		| undefined;
	return {
		lookupFailure: () =>
			Effect.sync(() =>
				lookup === undefined || Result.isSuccess(lookup.result)
					? "no failed lookup"
					: { cause: Predicate.hasProperty(lookup.result.failure, "cause") ? "kept" : "none", text: String(lookup.result.failure) },
			),
		lookupProfiles: Effect.fn("AuthStory.lookupProfiles")(function* (ids: readonly string[]) {
			story.tell(`public profiles are looked up for ${ids.length} ids through Better Auth`);
			const start = host.queries.length;
			const recorder = yield* logRecorder;
			const result = yield* userProfiles(host.profiles, ids).pipe(Effect.result, Effect.provide(recorder.layer));
			lookup = { logs: recorder.logs.map(({ message }) => message), queries: host.queries.slice(start).map(({ values }) => values), result };
			return Result.isSuccess(result)
				? [...result.success].sort((left, right) => left.name.localeCompare(right.name))
				: `failed with ${errorWords(result.failure)}`;
		}),
		profileQueries: () => Effect.sync(() => lookup?.queries ?? []),
		providerLogs: () => Effect.sync(() => lookup?.logs ?? []),
		renameProfile: Effect.fn("AuthStory.renameProfile")(function* (headers: Headers, name: string) {
			story.tell(`the signed-in user changes their name to ${name}`);
			yield* Effect.promise(() => host.auth.api.updateUser({ body: { name }, headers }));
		}),
		signInProfile: Effect.fn("AuthStory.signInProfile")(function* (fields: {
			readonly email: string;
			readonly name: string;
			readonly image?: string;
		}) {
			story.tell(`sign in ${fields.name} through Better Auth`);
			return yield* signedInUser(host.auth, fields);
		}),
		stopAuthStorage: Effect.fn("AuthStory.stopAuthStorage")(function* () {
			story.tell("the auth storage pool closes");
			yield* host.stopStorage;
		}),
	};
}
