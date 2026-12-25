import { Effect, Queue } from "effect";
import { installedBuild } from "#client/adapters/phoneCalls.ts";
import { NativeFailed } from "#client/NativeFailed.ts";
import type { PhonePart } from "#client/PhonePart.ts";
import { PhonePlugins } from "#client/PhonePlugins.ts";
import { offeredPage, rolledBackPage } from "#client/parts/adapters/pageMemory.ts";
import { type PageUpdater, pageUpdater } from "#client/parts/adapters/pageUpdater.ts";
import { type FailureReport, failureReports } from "#client/parts/failureReports.ts";
import { offerNewer } from "#client/parts/offerNewer.ts";
import { pageAtStart } from "#client/parts/pageAtStart.ts";
import { pageBeforeDrawing } from "#client/parts/pageBeforeDrawing.ts";
import { restartInto } from "#client/parts/restartInto.ts";
import { resumes } from "#client/parts/resumes.ts";
import { rememberLeftRoute } from "#client/parts/routeAfterUpdate.ts";
import { askingPhone } from "#feed/AskingPhone.ts";
import { CAPACITOR, shellOf } from "#feed/capacitorShell.ts";
import { pageVersion, versionText } from "#feed/PageVersion.ts";
import { verifyRelease } from "#feed/verifyRelease.ts";
import type { NativeApp } from "#NativeApp.ts";
import { pageHost } from "#pageHost.ts";

type Updates = NonNullable<NonNullable<NativeApp["parts"]>["updates"]>;

const recallRollback = Effect.fnUntraced(function* (updater: PageUpdater, report: FailureReport) {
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

const watchHost = Effect.fn("Native.watchHost")(function* (
	app: NativeApp,
	{ publicKey }: Updates,
	updater: PageUpdater,
	resumed: Queue.Dequeue<void>,
) {
	const drawn = yield* pageBeforeDrawing;
	const report = yield* failureReports;
	const phone = yield* PhonePlugins;
	yield* Effect.addFinalizer(() => Effect.sync(() => offerNewer({ host: undefined })));
	const offer = Effect.fnUntraced(function* (asking: string) {
		const token = yield* updater.askHost(`?${asking}`);
		return token === null
			? undefined
			: yield* Effect.mapError(
					verifyRelease(app, publicKey, token),
					(cause) => new NativeFailed({ cause, message: "The host's update was refused" }),
				);
	});

	const check = Effect.gen(function* () {
		const refused = yield* recallRollback(updater, report);
		const running = yield* updater.running;
		const { number, system } = yield* installedBuild;
		const release = yield* offer(askingPhone(system, number, running.builtAt));
		const held = yield* updater.held;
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
			return offerNewer({ host: newer ? { ...(yield* updater.outlet), version: release.archive } : undefined });
		}
		if (page === undefined) {
			offerNewer({ host: undefined });
		}
		const ready = page ?? (yield* updater.download(release));
		yield* offeredPage.write({ archive: release.archive, version: versionText({ builtAt: release.iat, page: release.page }) });
		// The screen's action runs it, which knows no phone.
		const take = restartInto(updater, ready).pipe(Effect.provideService(PhonePlugins, phone), Effect.tapError(report));
		return offerNewer({ host: { by: "restart", take, version: release.archive } });
	}).pipe(Effect.catchTag("NativeFailed", report));

	yield* drawn;
	yield* Effect.catchTag(updater.confirm, "NativeFailed", report);
	return yield* Effect.forever(Effect.andThen(check, Queue.take(resumed)));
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
	start: Effect.fnUntraced(function* (app, shell) {
		const chosen = declared(app);
		if (chosen === undefined) {
			return;
		}
		const resumed = yield* resumes(shell);
		yield* Effect.acquireRelease(
			Effect.sync(() => document.addEventListener("visibilitychange", rememberLeftRoute)),
			() => Effect.sync(() => document.removeEventListener("visibilitychange", rememberLeftRoute)),
		);
		yield* watchHost(app, chosen, yield* pageUpdater(app.origin), resumed);
	}),
};
