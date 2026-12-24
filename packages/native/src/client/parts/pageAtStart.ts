import { Effect, Option } from "effect";
import { launchHandled } from "#client/adapters/launchMark.ts";
import { offeredPage, rolledBackPage, unconfirmedStarts } from "#client/parts/adapters/pageMemory.ts";
import { type PageUpdater, pageUpdater } from "#client/parts/adapters/pageUpdater.ts";
import { reopenRoute } from "#client/parts/reopenRoute.ts";
import { restartInto, startInto } from "#client/parts/restartInto.ts";
import { leftRoute } from "#client/parts/routeAfterUpdate.ts";
import { pageVersion, versionText } from "#feed/PageVersion.ts";
import { verifyRelease } from "#feed/verifyRelease.ts";
import type { NativeApp } from "#NativeApp.ts";

const STARTS = 2;

// The phone waits up to half a minute before it takes a page back, and begins again whenever the person opens the app again. So a page that
// worked in none of its starts ends that itself.
const failsAgain = Effect.fnUntraced(function* ({ archive, version }: { readonly archive: string; readonly version: string }) {
	const before = yield* unconfirmedStarts.read;
	const starts = before?.version === version ? before.starts : 0;
	yield* unconfirmedStarts.write({ starts: starts + 1, version });
	if (starts < STARTS) {
		return false;
	}
	yield* rolledBackPage.write({ archive, reported: false, version });
	return true;
});

const ASKS_FOR = "2 seconds";

// A host can take back an update while the app is closed, so the page that waits starts only if the host still names it. Without an
// answer, such as on a train, it starts: the host offered it, and the phone checked it then.
const stillOffered = Effect.fnUntraced(function* (app: NativeApp, updater: PageUpdater, archive: string) {
	const publicKey = app.parts?.updates?.publicKey ?? "";
	const answer = yield* Effect.option(Effect.timeout(updater.askHost(), ASKS_FOR));
	if (Option.isNone(answer)) {
		return true;
	}
	const release = answer.value === null ? undefined : yield* Effect.option(verifyRelease(app, publicKey, answer.value));
	return release !== undefined && Option.isSome(release) && release.value.archive === archive;
});

export const pageAtStart = Effect.fnUntraced(function* (app: NativeApp) {
	const updater = yield* pageUpdater(app.origin);
	const left = yield* leftRoute.read;
	const running = yield* updater.running;
	yield* reopenRoute(running.archive);
	if (!running.confirmed && (yield* failsAgain({ archive: running.archive, version: versionText(running) }))) {
		return yield* updater.startLastPage;
	}
	if (!running.installed && (yield* updater.embedded).builtAt > running.builtAt) {
		return yield* updater.startEmbedded;
	}
	const [offered, rolledBack] = [yield* offeredPage.read, yield* rolledBackPage.read];
	if (offered === undefined || offered.archive === rolledBack?.archive || pageVersion(offered.version).builtAt <= running.builtAt) {
		return;
	}
	const waiting = (yield* updater.held).find(({ checksum, status }) => status === "pending" && checksum === offered.archive);
	if (waiting !== undefined && (yield* stillOffered(app, updater, offered.archive))) {
		yield* (yield* launchHandled) ? restartInto(updater, waiting) : startInto(updater, waiting, left);
	}
});
