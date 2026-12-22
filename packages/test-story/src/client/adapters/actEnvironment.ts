import type * as React from "react";

const ACT_ENVIRONMENT = "IS_REACT_ACT_ENVIRONMENT";
const OPEN_ACTS = Symbol.for("test-story.open-acts");

interface OpenActs {
	acts: number;
	before: unknown;
}

// React warns about updates outside act only while this flag is true, so it is true only while an act runs, as React Testing Library does.
// React reopens an act's queue when its result is awaited, even for a sync callback, so the flag stays on until that result settles, and a
// count, not each act's previous value, keeps it on while overlapping acts run. A test process can load this module more than once, and
// every copy sets the same flag, so they share one count.
const open: OpenActs = Reflect.get(globalThis, OPEN_ACTS) ?? { acts: 0, before: undefined };
Reflect.set(globalThis, OPEN_ACTS, open);

// React settles one act twice when a render in it throws, so only the first leave counts.
function enter() {
	if (open.acts === 0) {
		open.before = Reflect.get(globalThis, ACT_ENVIRONMENT);
	}
	open.acts += 1;
	Reflect.set(globalThis, ACT_ENVIRONMENT, true);
	let inside = true;
	return () => {
		if (!inside) {
			return;
		}
		inside = false;
		open.acts -= 1;
		if (open.acts === 0) {
			Reflect.set(globalThis, ACT_ENVIRONMENT, open.before);
		}
	};
}

export function actEnvironment(act: typeof React.act) {
	function marked<T>(callback: () => Promise<T>): Promise<T>;
	function marked(callback: () => void): void;
	function marked(callback: () => unknown): unknown {
		const leave = enter();
		let result: PromiseLike<unknown>;
		try {
			result = act(callback);
		} catch (error) {
			leave();
			throw error;
		}
		return new Promise((resolve, reject) => {
			result.then(
				(value) => {
					leave();
					resolve(value);
				},
				(error: unknown) => {
					leave();
					reject(error);
				},
			);
		});
	}
	return marked;
}
