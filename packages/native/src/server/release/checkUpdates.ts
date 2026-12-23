import { Effect } from "effect";
import { HttpClientRequest } from "effect/http";
import { shellOf } from "#feed/capacitorShell.ts";
import { FEED_PATH, Feed } from "#feed/PageRelease.ts";
import { SIGNING_KEY } from "#feed/signingKey.ts";
import { verifyRelease } from "#feed/verifyRelease.ts";
import type { NativeApp } from "#NativeApp.ts";
import type { Platform } from "#projects/platform.ts";
import { allPassed } from "#server/release/allPassed.ts";
import { askStore, storeProblem } from "#server/release/askStore.ts";
import { refuse } from "#server/release/Refused.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";

const checkServed = Effect.fn("Native.checkServed")(function* (platform: Platform, app: NativeApp, publicKey: string, build: number) {
	const { release } = yield* askStore(app.origin, HttpClientRequest.get(new URL(FEED_PATH, app.origin)), Feed).pipe(
		Effect.mapError((error) => refuse(`Deploy the site with nativeUpdates among its routes; ${storeProblem(error)}`)),
	);
	if (release === null) {
		return yield* refuse(
			`Set ${SIGNING_KEY} for the build for production, run shivaedev-native updates build after the web build there, and deploy the site; ${app.origin} has no update`,
		);
	}
	const served = yield* verifyRelease(app, publicKey, release).pipe(
		Effect.mapError(() =>
			refuse(
				`Deploy the site from this declaration, signed with the key that belongs to its publicKey; the app would refuse the update that ${app.origin} serves`,
			),
		),
	);
	const { minimumBuild } = shellOf(served);
	if (build < minimumBuild[platform]) {
		return yield* refuse(`Deploy the site from this declaration; the update that ${app.origin} serves needs build ${minimumBuild[platform]}`);
	}
});

// What keeps this build from taking the update that the host serves now. People would notice only after the store has the app, and a wrong
// key in it can be changed by nothing but another release.
export const checkUpdates = Effect.fn("Native.checkUpdates")(function* (platform: Platform, { app, build }: ReleaseRequest) {
	const updates = app.parts?.updates;
	if (updates === undefined) {
		return;
	}
	const own = updates.minimumBuild[platform];
	const declared =
		build < own
			? refuse(
					`Release build ${own} or a later one, or lower parts.updates.minimumBuild.${platform} in src/nativeApp.ts; build ${build} would tell people at once that it is too old`,
				)
			: Effect.void;
	const served = checkServed(platform, app, updates.publicKey, Math.max(build, own));
	yield* Effect.fromResult(allPassed(yield* Effect.all({ declared, served }, { mode: "result" })));
});
