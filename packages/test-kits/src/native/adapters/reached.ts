import type { StoreState } from "#native/StoreState.ts";

// A held answer says what the store knew when it was asked.
export function reached<A>(store: StoreState, answer: () => A) {
	if (store.offline) {
		return Promise.reject(new Error("The phone is offline"));
	}
	const said = answer();
	if (!store.holdsNext) {
		return Promise.resolve(said);
	}
	store.holdsNext = false;
	return new Promise<A>((resolve) => {
		store.late = () => resolve(said);
	});
}
