import { ambient } from "#adapters/ambient.ts";

const told = ambient<string[] | undefined>(undefined);

// The ids in what a dialog or a popover would show. It is drawn for that, and its controls tell theirs and name nothing.
export function idsInside(ids: () => readonly string[]) {
	const all: string[] = [];
	const shown = told.within(all, ids);
	return [...shown, ...all].filter((each) => each !== "").join();
}

export function tellInside(ids: string) {
	told.now()?.push(ids);
	return told.now() !== undefined;
}
