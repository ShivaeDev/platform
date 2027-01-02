import type { Drawing } from "#ui/draw/Drawing.ts";

const LONGEST_SPOKEN = 60;

// A row that moves changes its number, so it is called by the first words in it: "Saw is now 1 of 3".
export function wordsInRow({ drawn, form }: Drawing, place: string): string | undefined {
	return [...drawn.names.keys()]
		.filter((path) => path.startsWith(`${place}.`) && !drawn.rows.has(path))
		.map((path) => {
			const draft = form.draftAt(path) ?? "";
			const reads = draft === "" ? undefined : drawn.reads.get(path);
			return (reads?.(draft) ?? (typeof draft === "string" ? draft : "")).trim().slice(0, LONGEST_SPOKEN);
		})
		.find((words) => /\p{L}/u.test(words));
}
