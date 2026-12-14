import { Console, Effect, Option, type Ref, Result } from "effect";
import type { Arrival } from "#server/release/Arrival.ts";
import { buildBundle } from "#server/release/android/buildBundle.ts";
import { checkBundle } from "#server/release/android/checkBundle.ts";
import { checkTools } from "#server/release/android/checkTools.ts";
import { highestPlayBuild } from "#server/release/android/highestPlayBuild.ts";
import { playAccount } from "#server/release/android/playAccount.ts";
import { publishToPlay } from "#server/release/android/publishToPlay.ts";
import { uploadKey } from "#server/release/android/uploadKey.ts";
import { refuse } from "#server/release/Refused.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { refuseUsedBuild } from "#server/release/refuseUsedBuild.ts";

// The highest build number Google Play and Android take.
const HIGHEST_BUILD = 2_100_000_000;

const FIRST_UPLOAD = "Upload the first build by hand in Play Console > Test and release > Testing > Internal testing";

const checkPlay = Effect.fn("Native.checkPlay")(function* (request: ReleaseRequest) {
	const { app, build, dryRun, root } = request;
	if (build > HIGHEST_BUILD) {
		return yield* refuse(`Choose --build ${HIGHEST_BUILD} or lower; Android takes none above it`);
	}
	const account = yield* playAccount(root);
	const highest = yield* highestPlayBuild(request, account);
	if (Option.isNone(highest) && !dryRun) {
		return yield* refuse(
			`${FIRST_UPLOAD}, because Google Play takes the first one only there and has none of ${app.id}. The same command with --dry-run makes the file`,
		);
	}
	yield* refuseUsedBuild(
		"Google Play",
		build,
		Option.getOrElse(highest, () => 0),
	);
	return { account, started: Option.isSome(highest) };
});

export const prepareAndroid = Effect.fn("Native.prepareAndroid")(function* (request: ReleaseRequest) {
	const checks = yield* Effect.all(
		{ key: uploadKey(request.root, request.app), play: checkPlay(request), tools: checkTools(request.root) },
		{ mode: "result" },
	);
	yield* refuseProblems(checks);
	const { key, play } = yield* Effect.fromResult(Result.all(checks));
	return {
		destination: play.started
			? "Google Play's internal testing"
			: `Google Play's internal testing, but Google Play has no build of ${request.app.id} yet. ${FIRST_UPLOAD}`,
		extension: "aab",
		make: Effect.fnUntraced(function* (folder: string) {
			yield* Console.log("Building and signing the Android app bundle, which takes some minutes");
			const file = yield* buildBundle(request, key, folder);
			return { facts: yield* checkBundle(request, file, key), file };
		}),
		store: "Google Play",
		upload: (file: string, arrival: Ref.Ref<Arrival>) => publishToPlay(request, play.account, file, arrival),
	};
});
