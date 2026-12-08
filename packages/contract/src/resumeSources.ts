import type { ResumeSource, ResumeWindow } from "#resume.ts";

function whileVisible(target: ResumeWindow, type: "online" | "visibilitychange" | "pageshow"): ResumeSource {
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

export function combinedSource(sources: readonly ResumeSource[]): ResumeSource {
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

export function windowSource(target: ResumeWindow): ResumeSource {
	const existing = windowSources.get(target);
	if (existing !== undefined) {
		return existing;
	}
	const made = combinedSource([whileVisible(target, "visibilitychange"), whileVisible(target, "online"), whileVisible(target, "pageshow")]);
	windowSources.set(target, made);
	return made;
}
