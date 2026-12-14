import { Clock, Effect, FileSystem, Redacted, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import type { NativeApp } from "#NativeApp.ts";
import { signToken } from "#server/release/adapters/signToken.ts";
import { askStore, storeProblem } from "#server/release/askStore.ts";
import type { AppleKey } from "#server/release/ios/AppleKey.ts";
import { refuse } from "#server/release/Refused.ts";

const STORE = "App Store Connect";
const API = "https://api.appstoreconnect.apple.com/v1";
const LIFETIME_SECONDS = 15 * 60;

const Apps = Schema.Struct({ data: Schema.Array(Schema.Struct({ attributes: Schema.Struct({ bundleId: Schema.String }), id: Schema.String })) });
const Builds = Schema.Struct({ data: Schema.Array(Schema.Struct({ attributes: Schema.Struct({ version: Schema.String }) })) });

const ADVICE = new Map([
	[401, "Check APPLE_API_KEY_ID, APPLE_API_ISSUER_ID and the key file"],
	[403, "Use a team key with Admin access, and accept any new agreement that App Store Connect shows"],
]);

const appleToken = Effect.fn("Native.appleToken")(function* ({ file, id, issuer }: AppleKey) {
	const fs = yield* FileSystem.FileSystem;
	const now = Math.floor((yield* Clock.currentTimeMillis) / 1000);
	const claims = { aud: "appstoreconnect-v1", exp: now + LIFETIME_SECONDS, iat: now, iss: issuer };
	return yield* signToken("ES256", Redacted.make(yield* fs.readFileString(file)), { kid: id }, claims);
});

// The highest build number App Store Connect has of the app. A build that is still processed or has expired counts too, because it
// never takes the same number twice.
export const highestTestFlightBuild = Effect.fn("Native.highestTestFlightBuild")(
	function* ({ id }: NativeApp, key: AppleKey) {
		const token = yield* appleToken(key);
		function list(path: string, urlParams: Readonly<Record<string, string>>) {
			return HttpClientRequest.get(`${API}${path}`, { urlParams }).pipe(HttpClientRequest.bearerToken(token));
		}
		// The filter also finds ids that only begin with this one.
		const apps = yield* askStore(STORE, list("/apps", { "fields[apps]": "bundleId", "filter[bundleId]": id }), Apps);
		const app = apps.data.find(({ attributes }) => attributes.bundleId === id);
		if (app === undefined) {
			return yield* refuse(`Create the app in App Store Connect > Apps > New App with the bundle id ${id}; it has none`);
		}
		const newest = { "fields[builds]": "version", "filter[app]": app.id, "limit": "200", "sort": "-uploadedDate" };
		const builds = yield* askStore(STORE, list("/builds", newest), Builds);
		return Math.max(0, ...builds.data.map(({ attributes }) => Number(attributes.version)).filter(Number.isSafeInteger));
	},
	Effect.catchTags({
		ApiClientError: (error) => refuse(`${ADVICE.get(error.status ?? 0) ?? "Try again"}. ${storeProblem(error)}`),
		UnreadableKey: () => refuse("Use the .p8 file that App Store Connect offered when the key was made; the API key file holds no such key"),
	}),
);
