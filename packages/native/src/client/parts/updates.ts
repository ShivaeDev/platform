import { Effect, Queue } from "effect";
import { sendErrorReport } from "@shivaedev/contract/adapters/sendErrorReport.ts";
import { findNewerPage } from "@shivaedev/contract/newerPage.ts";
import { PageUpdateFailed } from "#client/PageUpdateFailed.ts";
import type { PhonePart } from "#client/PhonePart.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { offeredPage, rolledBackPage } from "#client/parts/adapters/pageMemory.ts";
import { type PageUpdater, pageUpdater } from "#client/parts/adapters/pageUpdater.ts";
import { pageAtStart } from "#client/parts/pageAtStart.ts";
import { pageBeforeDrawing } from "#client/parts/pageBeforeDrawing.ts";
import { restartInto } from "#client/parts/restartInto.ts";
import { rememberLeftRoute } from "#client/parts/routeAfterUpdate.ts";
import { CAPACITOR, shellOf } from "#feed/capacitorShell.ts";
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
		yield* rolledBackPage.write({ archive: failed.checksum, reported: false, version: failed.version });
	}
	const rolledBack = yield* rolledBackPage.read;
	if (rolledBack?.reported === false) {
		const { builtAt } = pageVersion(rolledBack.version);
		const message = `The update built at ${new Date(builtAt * 1000).toISOString()} did not start and was rolled back`;
		if (yield* report({ cause: undefined, message })) {
			yield* rolledBackPage.write({ ...rolledBack, reported: true });
		}
	}
	return rolledBack?.archive;
});

const watchHost = Effect.fn("Native.watchHost")(function* (app: NativeApp, { publicKey }: Updates, updater: PageUpdater, asked: Queue.Queue<void>) {
	const drawn = yield* pageBeforeDrawing;
	const report = yield* failureReports(updater);
	const phone = yield* PhonePlugins;
	yield* Effect.addFinalizer(() => Effect.sync(() => findNewerPage(undefined)));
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
		const needs = release === undefined ? undefined : shellOf(release);
		const newer =
			release !== undefined
			&& needs !== undefined
			&& needs.capacitor >= CAPACITOR
			&& release.iat > running.builtAt
			&& release.page !== running.page
			&& release.archive !== refused;
		const fits = newer && needs.capacitor === CAPACITOR && number >= needs.minimumBuild[system];
		const page = fits ? held.find(({ checksum, status }) => status === "pending" && checksum === release.archive) : undefined;
		const useless = held.filter(({ id, status }) => (status === "pending" && id !== running.id && id !== page?.id) || status === "error");
		yield* Effect.forEach(useless, updater.discard, { discard: true });
		if (!fits) {
			return findNewerPage(newer ? { by: "store", take: updater.openStore, version: release.archive } : undefined);
		}
		if (page === undefined) {
			findNewerPage(undefined);
		}
		const ready = page ?? (yield* updater.download(release));
		yield* offeredPage.write({ archive: release.archive, version: versionText({ builtAt: release.iat, page: release.page }) });
		// The screen's action runs it, which knows no phone.
		const take = restartInto(updater, ready).pipe(Effect.provideService(PhonePlugins, phone), Effect.tapError(report));
		return findNewerPage({ by: "restart", take, version: release.archive });
	}).pipe(Effect.catchTag("PageUpdateFailed", report));

	yield* drawn;
	yield* Effect.catchTag(updater.confirm, "PageUpdateFailed", report);
	return yield* Effect.forever(Effect.andThen(check, Queue.take(asked)));
});

function declared({ parts }: NativeApp) {
	return pageHost() === undefined ? parts?.updates : undefined;
}

export const updates: PhonePart<"updates"> = {
	first: Effect.fnUntraced(function* (app) {
		if (declared(app) !== undefined) {
			yield* pageAtStart(app);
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
		yield* Effect.acquireRelease(
			Effect.sync(() => document.addEventListener("visibilitychange", rememberLeftRoute)),
			() => Effect.sync(() => document.removeEventListener("visibilitychange", rememberLeftRoute)),
		);
		yield* watchHost(app, chosen, yield* pageUpdater(app.origin), asked);
	}),
};
