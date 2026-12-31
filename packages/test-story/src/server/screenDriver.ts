import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import type * as Stream from "effect/Stream";
import { withLive } from "@shivaedev/test/withLive.ts";
import { directScreenAct, type ScreenAct, screenAct, screenPerform } from "#server/adapters/screenAct.ts";
import { screenElements } from "#server/adapters/screenElements.ts";
import { showComputer } from "#server/adapters/showComputer.ts";
import { screenInteractions } from "#server/screenInteractions.ts";
import { screenReadouts } from "#server/screenReadouts.ts";
import type { ScreenSignal } from "#server/screenSignal.ts";
import { screenWaits, WAIT_TIMEOUT_MS } from "#server/screenWaits.ts";
import { suggestSettling } from "#server/suggestSettling.ts";
import { targetName } from "#server/targetName.ts";
import type { ScreenClock } from "#server/watchedClock.ts";

export type ScreenFieldTarget = string | { readonly label: string | RegExp };

export interface ScreenRoleTarget {
	readonly name: string | RegExp;
	readonly role: string;
}

export type ScreenTarget = ScreenFieldTarget | ScreenRoleTarget;

export interface ScreenDriverOptions {
	readonly act?: ScreenAct;
	readonly activity?: ScreenSignal;
	readonly clock?: ScreenClock;
	readonly pending?: (() => boolean) | Stream.Stream<boolean> | ScreenSignal;
	readonly root: HTMLElement | (() => HTMLElement);
	readonly sync?: Effect.Effect<unknown, unknown>;
	readonly tell: (line: string) => void;
	readonly timeoutMs?: number;
	readonly transport?: ScreenDriverOptions["pending"];
}

export class MissingScreenPending extends Data.TaggedError("MissingScreenPending") {
	override readonly message =
		"Cannot settle the screen without a completion signal.\nhelp: Supply pending, activity or transport that stays busy until the resulting screen work is ready to render.";
}

export class MissingScreenSync extends Data.TaggedError("MissingScreenSync") {
	override readonly message =
		"Cannot sync the screen without a sync Effect.\nhelp: Supply sync, an Effect that completes once the screen's live queries show every change committed before it, such as screenSync(client, registry) from @shivaedev/contract/screenSync.ts.";
}

export type ScreenDriver<E = never> = Omit<ReturnType<typeof makeScreenActions>, "settle" | "sync"> & {
	settle: (options?: { readonly timeoutMs?: number }) => Effect.Effect<void, E>;
	sync: (options?: { readonly timeoutMs?: number }) => Effect.Effect<void, E | MissingScreenSync>;
	dialog: (target: string | ScreenRoleTarget) => ScreenDriver<E>;
	within: (container: ScreenTarget | HTMLElement) => ScreenDriver<E>;
};

export function screenDriver(
	options: ScreenDriverOptions &
		(
			| { readonly pending: NonNullable<ScreenDriverOptions["pending"]> }
			| { readonly activity: ScreenSignal }
			| { readonly transport: NonNullable<ScreenDriverOptions["transport"]> }
		),
): ScreenDriver;
export function screenDriver(options: ScreenDriverOptions): ScreenDriver<MissingScreenPending>;
export function screenDriver(options: ScreenDriverOptions): ScreenDriver<MissingScreenPending> {
	return makeDriver(options, true);
}

function makeDriver(options: ScreenDriverOptions, dialogs: boolean, dialogOwner?: () => HTMLElement): ScreenDriver<MissingScreenPending> {
	const suppliedRoot = options.root;
	const root = typeof suppliedRoot === "function" ? suppliedRoot : () => suppliedRoot;
	const elements = screenElements(root, dialogs);
	const owner = dialogOwner ?? root;
	const dialogElements = screenElements(owner);
	return {
		...makeScreenActions(options, dialogs),
		dialog: (target) => {
			function dialogRoot() {
				return dialogElements.dialog(target);
			}
			dialogRoot();
			return makeDriver({ ...options, root: dialogRoot }, false, owner);
		},
		within: (container) => {
			function scopedRoot() {
				return container instanceof HTMLElement ? elements.rendered(container, container.tagName.toLowerCase()) : elements.element(container);
			}
			scopedRoot();
			return makeDriver({ ...options, root: scopedRoot }, false, owner);
		},
	};
}

function unsynced(limit: number, screen: string | null) {
	return new Error(
		`The screen did not sync within ${limit}ms.\nhelp: Release held server work and check that the host serves the client's sync command.\nScreen: ${screen}`,
	);
}

function makeScreenActions(options: ScreenDriverOptions, dialogs: boolean) {
	const { root, pending, activity, transport, tell, act = directScreenAct, timeoutMs = WAIT_TIMEOUT_MS } = options;
	const supplied = pending !== undefined || activity !== undefined || transport !== undefined;
	const currentRoot = typeof root === "function" ? root : () => root;
	const elements = screenElements(currentRoot, dialogs);
	const waits = screenWaits({ ...options, act, pending, root: currentRoot }, elements, dialogs);
	const step = screenPerform(act, tell);
	const suggest = suggestSettling(options);
	function perform(line: string, action: () => void) {
		return Effect.tapDefect(step(line, action), suggest);
	}
	function settle(settings?: { readonly timeoutMs?: number }) {
		return supplied ? waits.settle(settings) : Effect.fail(new MissingScreenPending());
	}

	return {
		...screenReadouts(currentRoot, tell, dialogs),
		...screenInteractions(elements, perform),
		...waits,
		atComputer: () => perform("the person sits at a computer", showComputer),
		click: (selector: ScreenTarget) =>
			perform(`click ${targetName(selector)}`, () => {
				const element = elements.element(selector);
				elements.enabled(element, selector);
				element.focus();
				element.click();
			}),
		enter: (selector: ScreenFieldTarget, value: string) => perform(`enter a value in ${targetName(selector)}`, () => elements.enter(selector, value)),
		select: (selector: ScreenFieldTarget, words: string) =>
			perform(`select ${JSON.stringify(words)} in ${targetName(selector)}`, () => elements.select(selector, words)),
		settle,
		submit: (selector: ScreenTarget = "form") => perform(`submit ${targetName(selector)}`, () => elements.form(selector).requestSubmit()),
		sync: Effect.fnUntraced(function* (settings?: { readonly timeoutMs?: number }) {
			if (options.sync === undefined) {
				return yield* new MissingScreenSync();
			}
			const limit = settings?.timeoutMs ?? timeoutMs;
			tell("wait for the screen to show every change committed so far");
			yield* withLive(
				screenAct(
					act,
					Effect.timeoutOrElse(Effect.orDie(options.sync), { duration: limit, orElse: () => Effect.die(unsynced(limit, currentRoot().textContent)) }),
				),
			);
			yield* settle(settings);
		}),
	};
}
