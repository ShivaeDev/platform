import { Context } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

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

function whileVisible(target: ResumeWindow, type: ResumeEvent): ResumeSource {
	return (resume) => {
		function visible() {
			if (target.document.visibilityState === "visible") {
				resume();
			}
		}
		target.addEventListener(type, visible);
		return () => target.removeEventListener(type, visible);
	};
}

function combinedSource(sources: readonly ResumeSource[]): ResumeSource {
	return (resume) => {
		const stops = sources.map((source) => source(resume));
		return () => {
			for (const stop of stops) {
				stop();
			}
		};
	};
}

// A window's source is built once, so every client on that window keys the same shared socket.
const windowSources = new WeakMap<ResumeWindow, ResumeSource>();

function windowSource(target: ResumeWindow): ResumeSource {
	const existing = windowSources.get(target);
	if (existing !== undefined) {
		return existing;
	}
	const made = combinedSource([whileVisible(target, "visibilitychange"), whileVisible(target, "online"), whileVisible(target, "pageshow")]);
	windowSources.set(target, made);
	return made;
}

declare const window: ResumeWindow | undefined;

const noResume = combinedSource([]);

function browserResume(): ResumeSource {
	return typeof window === "undefined" ? noResume : windowSource(window);
}

export type ResumeSource = (resume: () => void) => () => void;

// One source per application: the client runtimes and the session check read it from Effect's environment, so they resume together.
export const ResumeSource = Context.Reference<ResumeSource>("@shivaedev/contract/ResumeSource", { defaultValue: browserResume });

export function appResume({ window: target, native }: ResumeOptions): ResumeSource {
	return combinedSource([...(target === undefined ? [] : [windowSource(target)]), ...(native === undefined ? [] : [native])]);
}

export const resumeSignal = Atom.family((runtime: Atom.Atom<AsyncResult.AsyncResult<Context.Context<never>, unknown>>) =>
	Atom.readable((get) => {
		const services = get(runtime);
		if (!AsyncResult.isSuccess(services)) {
			return 0;
		}
		let count = 0;
		get.addFinalizer(
			Context.get(
				services.value,
				ResumeSource,
			)(() => {
				count += 1;
				get.setSelf(count);
			}),
		);
		return count;
	}),
);
