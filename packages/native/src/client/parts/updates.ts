import { Effect, Queue } from "effect";
import { sendErrorReport } from "@shivaedev/contract/adapters/sendErrorReport.ts";
import { PageUpdateFailed } from "#client/PageUpdateFailed.ts";
import type { PhonePart } from "#client/PhonePart.ts";
import { offerPageUpdates } from "#client/pageUpdate.ts";
import { rolledBackPage, unconfirmedStarts } from "#client/parts/adapters/pageMemory.ts";
import { type PageUpdater, pageUpdater } from "#client/parts/adapters/pageUpdater.ts";
import { pageBeforeDrawing } from "#client/parts/pageBeforeDrawing.ts";
import { pageVersion, versionText } from "#feed/PageVersion.ts";
import { verifyRelease } from "#feed/verifyRelease.ts";
import type { NativeApp } from "#NativeApp.ts";
import { pageHost } from "#pageHost.ts";

type Updates = NonNullable<NonNullable<NativeApp["parts"]>["updates"]>;

// Writes each failure to the host's error log, once for as long as the page runs. What the host did not take is told again next time.
const failureReports = Effect.fnUntraced(function* (updater: PageUpdater) {
	const told = new Set<string>();
	const { number, system } = yield* updater.build;
	return Effect.fnUntraced(function* ({ cause, message }: Pick<PageUpdateFailed, "cause" | "message">) {
		const reason = cause instanceof Error ? `${message}: ${cause.message}` : message;
		yield* Effect.logWarning(reason, cause);
		if (told.has(reason)) {
			return true;
		}
		const taken = yield* sendErrorReport({ kind: "error", message: `${reason} (${system} build ${number})` });
		if (taken === "taken") {
			told.add(reason);
		}
		return taken === "taken";
	});
});

const recallRollback = Effect.fnUntraced(function* (updater: PageUpdater, report: Effect.Success<ReturnType<typeof failureReports>>) {
	const failed = yield* updater.failed;
	if (failed !== undefined) {
		yield* rolledBackPage.write({ reported: false, version: failed });
	}
	const rolledBack = yield* rolledBackPage.read;
	if (rolledBack?.reported === false) {
		const { builtAt } = pageVersion(rolledBack.version);
		const message = `The update built at ${new Date(builtAt * 1000).toISOString()} did not start and was rolled back`;
		if (yield* report({ cause: undefined, message })) {
			yield* rolledBackPage.write({ ...rolledBack, reported: true });
		}
	}
	return rolledBack === undefined ? undefined : pageVersion(rolledBack.version).page;
});

const watchHost = Effect.fn("Native.watchHost")(function* (app: NativeApp, { publicKey }: Updates, updater: PageUpdater, asked: Queue.Queue<void>) {
	const drawn = yield* pageBeforeDrawing;
	const report = yield* failureReports(updater);
	let next: Effect.Effect<void, PageUpdateFailed> = Effect.void;
	const show = yield* offerPageUpdates(Effect.suspend(() => next));
	const offer = Effect.gen(function* () {
		const token = yield* updater.askHost;
		return token === null
			? undefined
			: yield* Effect.mapError(
					verifyRelease(app, publicKey, token),
					(cause) => new PageUpdateFailed({ cause, message: "The host's update was refused" }),
				);
	});

	const check = Effect.gen(function* () {
		const refused = yield* recallRollback(updater, report);
		const release = yield* offer;
		const running = yield* updater.running;
		const held = yield* updater.held;
		const { number, system } = yield* updater.build;
		const newer = release !== undefined && release.iat > running.builtAt && release.page !== running.page && release.page !== refused;
		const fits = newer && number >= release.minimumBuild[system];
		const wanted = fits ? versionText({ builtAt: release.iat, page: release.page }) : undefined;
		const waiting = held.filter(({ status, version }) => status === "pending" && pageVersion(version).builtAt > running.builtAt);
		const useless = waiting.filter(({ version }) => version !== wanted);
		yield* Effect.forEach([...useless, ...held.filter(({ status }) => status === "error")], updater.discard, { discard: true });
		if (!fits) {
			next = updater.openStore;
			return show(newer ? "tooOld" : "none");
		}
		let page = waiting.find(({ version }) => version === wanted);
		if (page === undefined) {
			show("downloading");
			page = yield* updater.download(release).pipe(Effect.onError(() => Effect.sync(() => show("none"))));
		}
		next = updater.startPage(page).pipe(Effect.tapError(report));
		return show("ready");
	}).pipe(Effect.catchTag("PageUpdateFailed", report));

	yield* drawn;
	yield* Effect.catchTag(updater.confirm, "PageUpdateFailed", report);
	return yield* Effect.forever(Effect.andThen(check, Queue.take(asked)));
});

const STARTS = 2;

// The phone waits up to half a minute before it takes a page back, and begins again whenever the person opens the app again. So a page that
// worked in none of its starts ends that itself.
const failsAgain = Effect.fnUntraced(function* (version: string) {
	const before = yield* unconfirmedStarts.read;
	const starts = before?.version === version ? before.starts : 0;
	yield* unconfirmedStarts.write({ starts: starts + 1, version });
	if (starts < STARTS) {
		return false;
	}
	yield* rolledBackPage.write({ reported: false, version });
	return true;
});

function declared({ parts }: NativeApp) {
	return pageHost() === undefined ? parts?.updates : undefined;
}

export const updates: PhonePart<"updates"> = {
	first: Effect.fnUntraced(function* (app) {
		if (declared(app) === undefined) {
			return;
		}
		const updater = yield* pageUpdater(app.origin);
		const running = yield* updater.running;
		if (!running.confirmed && (yield* failsAgain(versionText(running)))) {
			return yield* updater.startLastPage;
		}
		if ((yield* updater.embedded).builtAt > running.builtAt) {
			return yield* updater.startEmbedded;
		}
		const rolledBack = yield* rolledBackPage.read;
		const newer = (yield* updater.held).filter(
			({ status, version }) => status === "pending" && version !== rolledBack?.version && pageVersion(version).builtAt > running.builtAt,
		);
		const [newest] = newer.toSorted((left, right) => pageVersion(right.version).builtAt - pageVersion(left.version).builtAt);
		if (newest !== undefined) {
			yield* updater.startPage(newest);
		}
	}),
	name: "updates",
	start: Effect.fnUntraced(function* (app, { onResume }) {
		const chosen = declared(app);
		if (chosen === undefined) {
			return;
		}
		const asked = yield* Queue.sliding<void>(1);
		yield* Effect.acquireRelease(
			Effect.sync(() => onResume(() => Queue.offerUnsafe(asked, undefined))),
			(stop) => Effect.sync(stop),
		);
		yield* watchHost(app, chosen, yield* pageUpdater(app.origin), asked);
	}),
};
