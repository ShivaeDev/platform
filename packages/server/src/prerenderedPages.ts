import { Data, Effect, FileSystem, Option, Path, Schema } from "effect";
import { HttpServerRequest } from "effect/http";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";

const Manifest = Schema.fromJsonString(Schema.Struct({ pages: Schema.Array(Schema.Struct({ file: Schema.String, path: Schema.String })) }));

export class PrerenderedManifestInvalid extends Data.TaggedError("PrerenderedManifestInvalid")<{ readonly message: string }> {}

export const PRERENDERED = "/prerendered/";

// The build writes the marketing pages and their manifest under prerendered/; a root without one serves the app shell everywhere.
export const prerenderedPages = Effect.fn("Server.prerenderedPages")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.join(root, "prerendered");
	const manifest = path.join(folder, "manifest.json");
	const read = yield* fs.readFileString(manifest).pipe(
		Effect.map(Option.some),
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<string>())),
		Effect.mapError((error) => new PrerenderedManifestInvalid({ message: `${manifest}: ${error.message}` })),
	);
	if (Option.isNone(read)) {
		return new Map<string, string>();
	}
	const { pages } = yield* Schema.decodeUnknownEffect(Manifest)(read.value).pipe(
		Effect.mapError((error) => new PrerenderedManifestInvalid({ message: `${manifest} is not the manifest the build writes: ${error.message}` })),
	);
	return new Map(pages.map((page) => [page.path, path.join(folder, page.file)]));
});

export const SESSION_LOOKUP_TIMEOUT = "1 second";

// `/` is the marketing home to a visitor without a session and the app to one with a session. A visitor without cookies has none,
// and one the auth owner cannot answer for in time gets the app, which is safe for anyone since it checks again in the browser.
export const servesMarketingHome = Effect.fn("Server.servesMarketingHome")(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	if (request.headers.cookie === undefined || request.headers.cookie === "") {
		return true;
	}
	const policy = yield* Effect.serviceOption(SessionPolicy);
	if (Option.isNone(policy)) {
		return true;
	}
	return yield* policy.value.provider.get(request.headers).pipe(
		Effect.map(Option.isNone),
		Effect.catchTag("AuthUnavailable", () => Effect.succeed(false)),
		Effect.timeoutOrElse({ duration: SESSION_LOOKUP_TIMEOUT, orElse: () => Effect.succeed(false) }),
	);
});
