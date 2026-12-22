import { Console, Effect, Option, type Ref, Result } from "effect";
import type { Arrival } from "#server/release/Arrival.ts";
import { appInPlay } from "#server/release/android/appInPlay.ts";
import { buildBundle } from "#server/release/android/buildBundle.ts";
import { checkBundle } from "#server/release/android/checkBundle.ts";
import { checkSupplied } from "#server/release/android/checkSupplied.ts";
import { checkTools } from "#server/release/android/checkTools.ts";
import { playAccount } from "#server/release/android/playAccount.ts";
import { publishToPlay } from "#server/release/android/publishToPlay.ts";
import { uploadKey } from "#server/release/android/uploadKey.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";
import { refuse } from "#server/release/Refused.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { setting } from "#server/release/setting.ts";
import { usedBuild } from "#server/release/usedBuild.ts";

const ACCOUNT = "PLAY_SERVICE_ACCOUNT_FILE";

const FIRST_UPLOAD = "Upload the first build by hand in Play Console > Test and release > Testing > Internal testing";

const checkPlay = Effect.fn("Native.checkPlay")(function* (request: ReleaseRequest) {
	const { app, build, dryRun, root } = request;
	// An app's first file goes to Google Play by hand, so a dry run for it needs no service account yet.
	if (dryRun && Option.isNone(yield* setting(ACCOUNT))) {
		return Option.none();
	}
	const account = yield* playAccount(root);
	const { builds, waiting } = yield* appInPlay(request, account);
	const started = builds.length > 0;
	if (!(started || dryRun)) {
		return yield* refuse(
			`${FIRST_UPLOAD}, because Google Play takes the first one only there and has none of ${app.id}. The same command with --dry-run makes the file`,
		);
	}
	const problems = [...usedBuild("Google Play", build, Math.max(0, ...builds)), ...waiting];
	return problems.length === 0 ? Option.some({ account, started }) : yield* refuse(...problems);
});

export const prepareAndroid = Effect.fn("Native.prepareAndroid")(function* (request: ReleaseRequest) {
	const checks = yield* Effect.all(
		{ key: uploadKey(request.root, request.app), play: checkPlay(request), supplied: checkSupplied(request), tools: checkTools(request.root) },
		{ mode: "result" },
	);
	yield* refuseProblems(checks);
	const { key, play } = yield* Effect.fromResult(Result.all(checks));
	return {
		destination: Option.match(play, {
			onNone: () =>
				`Google Play's internal testing.\nThis dry run asked Google Play nothing, because ${ACCOUNT} is not set, so it skipped two checks: that Google Play has no build ${request.build} or higher of ${request.app.id}, and that no release waits in Play Console that this one could take along`,
			onSome: ({ started }) =>
				started
					? "Google Play's internal testing"
					: `Google Play's internal testing, but Google Play has no build of ${request.app.id} yet. ${FIRST_UPLOAD}`,
		}),
		extension: "aab",
		make: Effect.fnUntraced(function* (folder: string) {
			yield* Console.log("Building and signing the Android app bundle, which takes some minutes");
			const file = yield* buildBundle(request, key, folder);
			return { facts: yield* checkBundle(request, file, key), file };
		}),
		store: "Google Play",
		upload: (file: string, arrival: Ref.Ref<Arrival>) =>
			Option.match(play, {
				onNone: () => Effect.fail(new ReleaseFailed({ message: `Set the variable ${ACCOUNT}; only a dry run goes without it` })),
				onSome: ({ account }) => publishToPlay(request, account, file, arrival),
			}),
	};
});
