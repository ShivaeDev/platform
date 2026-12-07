import { Effect } from "effect";
import { act, type ReactNode } from "react";
import type { RootOptions } from "react-dom/client";
import { expectNoReactWarnings, type Rendered, render, act as renderedAct } from "@shivaedev/test-story/client/adapters/react.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import type { ScreenSignal } from "@shivaedev/test-story/server/screenSignal.ts";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });
export const screenWarnings = expectNoReactWarnings();

export class Screen {
	readonly roots: Rendered[] = [];
	tell: (line: string) => void;
	constructor(tell: (line: string) => void) {
		this.tell = tell;
	}
	driver(root: HTMLElement, activity?: ScreenSignal) {
		return screenDriver({ act, ...(activity === undefined ? {} : { activity }), root, tell: this.tell });
	}
	open(node: ReactNode = null, options?: RootOptions) {
		return render(node, options).pipe(Effect.tap((view) => Effect.sync(() => this.roots.push(view))));
	}
	act<A, E, R>(line: string, run: () => Effect.Effect<A, E, R>): Effect.Effect<void, E, R>;
	act(line: string, run: () => unknown): Effect.Effect<void>;
	act(line: string, run: () => unknown) {
		this.tell(line);
		return renderedAct(
			Effect.suspend(() => {
				const result = run();
				return Effect.isEffect(result) ? Effect.asVoid(result) : Effect.promise(async () => void (await result));
			}),
		);
	}
	inspect() {
		return {
			screens: this.roots.map(({ container }) => ({
				connected: container.isConnected,
				html: container.innerHTML,
				inputs: [...container.querySelectorAll("input")].map(({ name, value }) => ({ name, value })),
			})),
		};
	}
}
