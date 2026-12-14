import { Effect, Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { appResume, ResumeSource } from "@shivaedev/contract/resume.ts";

let shell: ResumeSource | undefined;
let registered = false;

// A runtime keeps the first layer it was given for a service, so the page gives it one that asks for the shell that runs when it builds.
export function followResume(onResume: ResumeSource) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			shell = onResume;
			if (!registered) {
				registered = true;
				Atom.runtime.addGlobalLayer(Layer.sync(ResumeSource, () => appResume({ window, ...(shell === undefined ? {} : { native: shell }) })));
			}
		}),
		() =>
			Effect.sync(() => {
				shell = undefined;
			}),
	);
}
