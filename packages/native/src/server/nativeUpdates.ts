import { Effect, FileSystem, Option, Path, Schema } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { publicOrigin } from "@shivaedev/environment/publicOrigin.ts";
import { phoneCounter } from "@shivaedev/server/phoneCounter.ts";
import { AskingPhone, phoneName } from "#feed/AskingPhone.ts";
import { FEED_FILE, FEED_PATH, Feed, UPDATE_FOLDER } from "#feed/PageRelease.ts";
import type { NativeApp } from "#NativeApp.ts";

const NOTHING = HttpServerResponse.empty({ status: 404 });

const decodeFeed = Schema.decodeEffect(Schema.fromJsonString(Feed));

// Serves what shivaedev-native updates build made. A host without an update, such as a preview's, answers that it has none and says so when
// it starts, so a phone can tell it from a host that forgot these routes.
export function nativeUpdates(app: NativeApp, folder: string = UPDATE_FOLDER) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			if (app.parts?.updates === undefined) {
				return;
			}
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const text = yield* fs.readFileString(path.join(folder, FEED_FILE)).pipe(
				Effect.map(Option.some),
				Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(Option.none<string>())),
				Effect.orDie,
			);
			const feed = Option.isSome(text) ? Option.some(yield* Effect.orDie(decodeFeed(text.value))) : Option.none<typeof Feed.Type>();
			if (Option.isNone(feed)) {
				// Installed apps ask the host at the app's own origin. Any other host is a preview, which needs no key.
				const asked = yield* publicOrigin.pipe(
					Effect.map(({ origin }) => origin === app.origin),
					Effect.orElseSucceed(() => false),
				);
				const log = asked ? Effect.logError : Effect.logWarning;
				yield* log(`${folder}/ holds no signed update, so installed apps get none from this host`);
			}
			const countPhone = yield* phoneCounter;
			yield* router.add(
				"GET",
				FEED_PATH,
				Effect.gen(function* () {
					const phone = yield* Effect.option(HttpServerRequest.schemaSearchParams(AskingPhone));
					if (Option.isSome(phone)) {
						yield* countPhone(phoneName(phone.value));
					}
					return yield* HttpServerResponse.json(
						Option.getOrElse(feed, () => ({ release: null })),
						{ headers: { "cache-control": "no-store" } },
					);
				}),
			);
			yield* router.add(
				"GET",
				`${FEED_PATH}/*`,
				Effect.gen(function* () {
					const { url } = yield* HttpServerRequest.HttpServerRequest;
					const file = /\/(?<file>[\da-f]{64}\.zip)(?:\?|$)/u.exec(url)?.groups?.file;
					if (file === undefined) {
						return NOTHING;
					}
					return yield* HttpServerResponse.file(path.join(folder, file), {
						contentType: "application/zip",
						headers: { "cache-control": "public, max-age=31536000, immutable" },
					}).pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(NOTHING)));
				}),
			);
		}),
	);
}
