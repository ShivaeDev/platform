import * as Atom from "effect/reactivity/Atom";
import { combinedSource, windowSource } from "#resumeSources.ts";

export type ResumeSource = (resume: () => void) => () => void;

type ResumeEvent = "online" | "visibilitychange" | "pageshow";

export interface ResumeWindow {
	readonly addEventListener: (type: ResumeEvent, listener: () => void) => void;
	readonly document: { readonly visibilityState: string };
	readonly removeEventListener: (type: ResumeEvent, listener: () => void) => void;
}

export interface ResumeOptions {
	readonly native?: ResumeSource;
	readonly window?: ResumeWindow;
}

declare const window: ResumeWindow | undefined;

const noResume = combinedSource([]);

export function appResume({ window: target, native }: ResumeOptions): ResumeSource {
	return combinedSource([...(target === undefined ? [] : [windowSource(target)]), ...(native === undefined ? [] : [native])]);
}

// Every client and session check that takes no source of its own shares this one, so they resume together on the same events.
export function browserResume(): ResumeSource {
	return typeof window === "undefined" ? noResume : windowSource(window);
}

export function resumeSignal(source: ResumeSource): Atom.Atom<number> {
	return Atom.readable((get) => {
		let count = 0;
		get.addFinalizer(
			source(() => {
				count += 1;
				get.setSelf(count);
			}),
		);
		return count;
	});
}
