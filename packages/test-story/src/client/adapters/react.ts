import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Scope from "effect/Scope";
import type { ReactNode } from "react";
import type { RootOptions } from "react-dom/client";
import { beforeEach, expect, vi } from "vitest";
import { mount, reactModules } from "#client/adapters/reactRoot.ts";

type CaughtErrorHandler = NonNullable<RootOptions["onCaughtError"]>;

export interface ReactWarningsReadout {
	readonly caughtErrors: readonly unknown[];
	readonly consoleErrors: readonly (readonly unknown[])[];
}

export interface ReactWarnings {
	readonly expectCaughtError: (matches: (error: unknown) => boolean) => CaughtErrorHandler;
	readonly onCaughtError: CaughtErrorHandler;
	readonly read: () => ReactWarningsReadout;
}

const acquireReactWarnings = Effect.acquireRelease(
	Effect.sync(() => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
		let consoleErrors: readonly (readonly unknown[])[] | undefined;
		const caughtErrors: unknown[] = [];
		const expectations: { caught: boolean }[] = [];
		const capture: ReactWarnings = {
			expectCaughtError: (matches) => {
				const expectation = { caught: false };
				expectations.push(expectation);
				return (error) => {
					if (matches(error)) {
						expectation.caught = true;
					} else {
						caughtErrors.push(error);
					}
				};
			},
			onCaughtError: (error) => {
				caughtErrors.push(error);
			},
			read: () => ({ caughtErrors: [...caughtErrors], consoleErrors: consoleErrors ?? errors.mock.calls.map((args) => [...args]) }),
		};
		return {
			capture,
			expectations,
			restore: () => {
				consoleErrors = capture.read().consoleErrors;
				errors.mockRestore();
			},
		};
	}),
	({ restore }) => Effect.sync(restore),
);

export const captureReactWarnings = Effect.map(acquireReactWarnings, ({ capture }) => capture);

export function expectNoReactWarnings() {
	let current: Effect.Success<typeof acquireReactWarnings>;
	beforeEach(({ onTestFinished }) => {
		const scope = Effect.runSync(Scope.make());
		current = Effect.runSync(Effect.provideService(acquireReactWarnings, Scope.Scope, scope));
		const { capture, expectations } = current;
		onTestFinished(() => {
			Effect.runSync(Scope.close(scope, Exit.void));
			const { consoleErrors, caughtErrors } = capture.read();
			expect(consoleErrors).toStrictEqual([]);
			expect(caughtErrors, "Unexpected caught React errors").toStrictEqual([]);
			expect(
				expectations.every(({ caught }) => caught),
				"Expected caught React error did not occur",
			).toBe(true);
		});
	});
	return {
		expectCaughtError(matches: (error: unknown) => boolean): NonNullable<RootOptions["onCaughtError"]> {
			return current.capture.expectCaughtError(matches);
		},
	};
}
export interface RenderOptions {
	readonly transition?: boolean;
}

export interface Rendered {
	readonly container: HTMLDivElement;
	readonly registry: AtomRegistry.AtomRegistry;
	readonly render: (node: ReactNode, options?: RenderOptions) => Effect.Effect<void>;
	readonly unmount: Effect.Effect<void>;
}

export const act = Effect.fnUntraced(function* <A, E, R>(body: Effect.Effect<A, E, R>) {
	const [, , , react] = yield* reactModules;
	const run = Effect.runPromiseExitWith(yield* Effect.context<R>());
	// A rejected callback leaves React's act queue open, so the body's failure is delivered after act closes.
	const exit = yield* Effect.promise(async () => {
		let outcome: Exit.Exit<A, E> = Exit.die(new Error("React act finished without running its body"));
		await react.act(async () => {
			outcome = await run(body);
		});
		return outcome;
	});
	return yield* exit;
});

export function render(node: ReactNode, options?: RootOptions): Effect.Effect<Rendered, never, Scope.Scope> {
	return Effect.acquireRelease(
		mount(options).pipe(Effect.tap((view) => Effect.onError(view.render(node), () => view.unmount))),
		(view) => view.unmount,
	);
}
