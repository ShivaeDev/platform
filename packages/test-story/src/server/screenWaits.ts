import * as Effect from "effect/Effect";
import { withLive } from "@shivaedev/test/withLive.ts";
import type { screenElements } from "#server/adapters/screenElements.ts";
import { NativeFieldRoleTarget } from "#server/adapters/screenQueries.ts";
import { loadingDeadline } from "#server/loadingDeadline.ts";
import type { ScreenDriverOptions, ScreenTarget } from "#server/screenDriver.ts";
import { screenLoading } from "#server/screenLoading.ts";
import { screenNavigation } from "#server/screenNavigation.ts";
import { targetName } from "#server/targetName.ts";
import { waitForScreen } from "#server/waitForScreen.ts";

type Options = Omit<ScreenDriverOptions, "act" | "root" | "timeoutMs" | "pending"> & {
	readonly act: NonNullable<ScreenDriverOptions["act"]>;
	readonly pending: ScreenDriverOptions["pending"];
	readonly root: () => HTMLElement;
	readonly timeoutMs: number;
};

const LOADING_TIMEOUT_MS = 10_000;

export function screenWaits(options: Options, elements: ReturnType<typeof screenElements>, dialogs: boolean) {
	const { act, pending, root, tell, timeoutMs } = options;
	const supplied = pending !== undefined || options.activity !== undefined || options.transport !== undefined;
	const loading = screenLoading(root, dialogs);
	function observation() {
		let busy: Effect.Effect<readonly string[]> = Effect.succeed([]);
		return {
			observed: (sample: typeof busy) => {
				busy = sample;
			},
			stillBusy: Effect.suspend(() => Effect.map(busy, (names) => `Still busy: ${names.join(", ") || "nothing"}`)),
		};
	}
	function dieWaiting(stillBusy: Effect.Effect<string>, message: (line: string) => string) {
		return Effect.flatMap(stillBusy, (line) => Effect.die(new Error(message(line))));
	}
	function unsettled(limit: number, stillBusy: Effect.Effect<string>) {
		return dieWaiting(
			stillBusy,
			(line) =>
				`The screen did not settle within ${limit}ms.\n${line}\nhelp: Release held requests and check the app's pending signal and renderer act adapter.\nScreen: ${root().textContent}`,
		);
	}
	function textUnfinished(name: string, limit: number, stillBusy: Effect.Effect<string>) {
		return dieWaiting(
			stillBusy,
			(line) => `The screen did not finish waiting for text ${name} within ${limit}ms.\n${line}\nhelp: Check the app's pending signal.`,
		);
	}
	function attempt<A>(read: () => A) {
		return Effect.try({ catch: (error) => error, try: read }).pipe(
			Effect.catchIf((error): error is NativeFieldRoleTarget => error instanceof NativeFieldRoleTarget, Effect.die),
		);
	}
	function wait<A>(
		line: string,
		read: Effect.Effect<A, unknown>,
		timeout: number | undefined,
		expired: (stillBusy: Effect.Effect<string>) => Effect.Effect<A>,
	) {
		const limit = timeout ?? timeoutMs;
		const { observed, stillBusy } = observation();
		return withLive(
			Effect.sync(() => tell(line)).pipe(
				Effect.andThen(
					Effect.raceFirst(
						waitForScreen({ ...options, act, observed, pending, root }, read),
						loadingDeadline(root, loading, limit, timeout === undefined ? LOADING_TIMEOUT_MS : limit, () => expired(stillBusy)),
					),
				),
			),
		);
	}
	// The error of a lookup names everything on the screen, which is too slow for each look of a wait.
	function present(target: ScreenTarget) {
		return attempt(() => elements.matches(target)).pipe(
			Effect.flatMap((matches) => (matches.length === 1 ? attempt(() => elements.element(target)) : Effect.fail(undefined))),
		);
	}
	return {
		find: (target: ScreenTarget, settings: { readonly timeout?: number } = {}) => {
			const limit = settings.timeout ?? timeoutMs;
			return wait(`find ${targetName(target)}`, present(target), settings.timeout, (stillBusy) => {
				const lookup = Effect.sync(() => elements.element(target));
				return supplied ? lookup.pipe(Effect.andThen(unsettled(limit, stillBusy))) : lookup;
			});
		},
		findText: (text: string | RegExp, settings: { readonly timeout?: number } = {}) => {
			const name = typeof text === "string" ? JSON.stringify(text) : String(text);
			const limit = settings.timeout ?? timeoutMs;
			return wait(
				`find text ${name}`,
				attempt(() => elements.textElement(text)),
				settings.timeout,
				(stillBusy) => Effect.sync(() => elements.textElement(text)).pipe(Effect.andThen(textUnfinished(name, limit, stillBusy))),
			);
		},
		gone: (target: ScreenTarget, settings: { readonly timeout?: number } = {}) => {
			const limit = settings.timeout ?? timeoutMs;
			function stillHere() {
				return new Error(
					`The screen did not lose ${targetName(target)} within ${limit}ms.\nhelp: Remove or hide every matching target and complete pending work.`,
				);
			}
			return withLive(
				Effect.sync(() => tell(`wait for ${targetName(target)} to disappear`)).pipe(
					Effect.andThen(
						waitForScreen(
							{ ...options, act, pending, root },
							Effect.suspend(() => (elements.matches(target).length === 0 ? Effect.void : Effect.fail(stillHere()))),
						),
					),
					Effect.timeoutOrElse({ duration: limit, orElse: () => Effect.die(stillHere()) }),
				),
			);
		},
		navigatedAway: (prefix: string, settings: { readonly timeout?: number } = {}) => {
			const limit = settings.timeout ?? timeoutMs;
			function timedOut() {
				return Effect.die(
					new Error(
						`The screen did not navigate to ${JSON.stringify(prefix)} within ${limit}ms.\nhelp: Trigger the redirect and check its destination.\nLocation: ${root().ownerDocument.location.href}`,
					),
				);
			}
			return withLive(
				Effect.sync(() => tell(`wait for navigation to ${JSON.stringify(prefix)}`)).pipe(
					Effect.andThen(screenNavigation(root, prefix)),
					Effect.timeoutOrElse({ duration: limit, orElse: timedOut }),
				),
			);
		},
		settle: (settings: { readonly timeoutMs?: number } = {}) => {
			const limit = settings.timeoutMs ?? timeoutMs;
			const { observed, stillBusy } = observation();
			return withLive(
				Effect.sync(() => tell("wait for the screen's pending work")).pipe(
					Effect.andThen(waitForScreen({ ...options, act, observed, pending, root }, Effect.void)),
					Effect.timeoutOrElse({ duration: limit, orElse: () => unsettled(limit, stillBusy) }),
				),
			);
		},
	};
}
