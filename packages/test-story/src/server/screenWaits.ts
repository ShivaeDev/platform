import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type { screenElements } from "#server/adapters/screenElements.ts";
import { NativeFieldRoleTarget } from "#server/adapters/screenQueries.ts";
import type { ScreenDriverOptions, ScreenTarget } from "#server/screenDriver.ts";
import { screenLoading } from "#server/screenLoading.ts";
import { screenNavigation } from "#server/screenNavigation.ts";
import { targetName } from "#server/targetName.ts";
import { waitForScreen } from "#server/waitForScreen.ts";
import { withLive } from "#server/withLive.ts";

type Options = Omit<ScreenDriverOptions, "act" | "root" | "pending"> & {
	readonly act: NonNullable<ScreenDriverOptions["act"]>;
	readonly pending: ScreenDriverOptions["pending"];
	readonly root: () => HTMLElement;
};

const FIND_TIMEOUT_MS = 3000;
export const WAIT_TIMEOUT_MS = 10_000;

export function screenWaits(options: Options, elements: ReturnType<typeof screenElements>, dialogs: boolean) {
	const { act, pending, root, tell, timeoutMs = WAIT_TIMEOUT_MS } = options;
	const findTimeoutMs = options.timeoutMs ?? FIND_TIMEOUT_MS;
	const supplied = pending !== undefined || options.activity !== undefined || options.transport !== undefined;
	const loading = screenLoading(root, dialogs);
	function observation() {
		let busy: Effect.Effect<readonly string[]> = Effect.succeed([]);
		return {
			isBusy: Effect.suspend(() => Effect.map(busy, (names) => names.length > 0)),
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
	function attempt<A>(read: () => A) {
		return Effect.try({ catch: (error) => error, try: read }).pipe(
			Effect.catchIf((error): error is NativeFieldRoleTarget => error instanceof NativeFieldRoleTarget, Effect.die),
		);
	}
	const wait = Effect.fnUntraced(function* <A, E>(
		line: string,
		read: Effect.Effect<A, E>,
		timeout: number | undefined,
		expired: (limit: number, stillBusy: Effect.Effect<string>) => Effect.Effect<A>,
	) {
		const limit = timeout ?? findTimeoutMs;
		const { isBusy, observed, stillBusy } = observation();
		const search = waitForScreen({ ...options, act, observed, pending, root }, read);
		tell(line);
		const found = yield* Effect.timeoutOption(search, limit);
		if (Option.isSome(found)) {
			return found.value;
		}
		const slow = timeout === undefined && limit < WAIT_TIMEOUT_MS && (loading() || (yield* isBusy));
		if (!slow) {
			return yield* expired(limit, stillBusy);
		}
		const late = yield* Effect.timeoutOption(search, WAIT_TIMEOUT_MS - limit);
		return Option.isSome(late) ? late.value : yield* expired(WAIT_TIMEOUT_MS, stillBusy);
	}, withLive);
	function within<A, E, R>(line: string, limit: number, work: Effect.Effect<A, E, R>, expired: () => Effect.Effect<never>) {
		return withLive(Effect.sync(() => tell(line)).pipe(Effect.andThen(work), Effect.timeoutOrElse({ duration: limit, orElse: expired })));
	}
	// The error of a lookup names everything on the screen, which is too slow for each look of a wait.
	function present(target: ScreenTarget) {
		return attempt(() => elements.matches(target)).pipe(
			Effect.flatMap((matches) => (matches.length === 1 ? attempt(() => elements.element(target)) : Effect.fail(undefined))),
		);
	}
	return {
		find: (target: ScreenTarget, settings: { readonly timeout?: number } = {}) =>
			wait(`find ${targetName(target)}`, present(target), settings.timeout, (limit, stillBusy) => {
				const lookup = Effect.sync(() => elements.element(target));
				return supplied ? lookup.pipe(Effect.andThen(unsettled(limit, stillBusy))) : lookup;
			}),
		findText: (text: string | RegExp, settings: { readonly timeout?: number } = {}) => {
			const name = typeof text === "string" ? JSON.stringify(text) : String(text);
			return wait(
				`find text ${name}`,
				attempt(() => elements.withText(text)).pipe(
					Effect.flatMap(([found, ...others]) => (found === undefined || others.length > 0 ? Effect.fail(undefined) : Effect.succeed(found))),
				),
				settings.timeout,
				(limit, stillBusy) => {
					const unfinished = `The screen did not finish waiting for text ${name} within ${limit}ms.`;
					const lookup = Effect.sync(() => elements.textElement(text));
					return Effect.andThen(
						lookup,
						dieWaiting(stillBusy, (line) => `${unfinished}\n${line}\nhelp: Check the app's pending signal.`),
					);
				},
			);
		},
		gone: (target: ScreenTarget, settings: { readonly timeout?: number } = {}) => {
			const limit = settings.timeout ?? timeoutMs;
			function stillHere() {
				return new Error(
					`The screen did not lose ${targetName(target)} within ${limit}ms.\nhelp: Remove or hide every matching target and complete pending work.`,
				);
			}
			return within(
				`wait for ${targetName(target)} to disappear`,
				limit,
				waitForScreen(
					{ ...options, act, pending, root },
					Effect.suspend(() => (elements.matches(target).length === 0 ? Effect.void : Effect.fail(stillHere()))),
				),
				() => Effect.die(stillHere()),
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
			return within(`wait for navigation to ${JSON.stringify(prefix)}`, limit, screenNavigation(root, prefix), timedOut);
		},
		settle: (settings: { readonly timeoutMs?: number } = {}) => {
			const limit = settings.timeoutMs ?? timeoutMs;
			const { observed, stillBusy } = observation();
			return within("wait for the screen's pending work", limit, waitForScreen({ ...options, act, observed, pending, root }, Effect.void), () =>
				unsettled(limit, stillBusy),
			);
		},
	};
}
