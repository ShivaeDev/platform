import type * as React from "react";

const ACT_ENVIRONMENT = "IS_REACT_ACT_ENVIRONMENT";

// React warns about updates outside act only while this flag is true, so it is true only while an act runs, as React Testing Library does.
// React reopens an act's queue when its result is awaited, even for a sync callback, so the flag stays on until that result settles, and a
// count, not each act's previous value, keeps it on while overlapping acts run.
const open: { acts: number; before: unknown } = { acts: 0, before: undefined };

function enter() {
	if (open.acts === 0) {
		open.before = Reflect.get(globalThis, ACT_ENVIRONMENT);
	}
	open.acts += 1;
	Reflect.set(globalThis, ACT_ENVIRONMENT, true);
}

function leave() {
	open.acts -= 1;
	if (open.acts === 0) {
		Reflect.set(globalThis, ACT_ENVIRONMENT, open.before);
	}
}

export function actEnvironment(act: typeof React.act) {
	function marked<T>(callback: () => Promise<T>): Promise<T>;
	function marked(callback: () => void): void;
	function marked(callback: () => unknown): unknown {
		enter();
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
