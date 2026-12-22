import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Scope from "effect/Scope";
import type { ReactNode } from "react";
import type { RootOptions } from "react-dom/client";
import { actEnvironment } from "#client/adapters/actEnvironment.ts";
import { mount, reactModules } from "#client/adapters/reactRoot.ts";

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
		await actEnvironment(react.act)(async () => {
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
