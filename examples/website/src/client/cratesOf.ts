import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

export interface Crate {
	readonly count: number;
	readonly key: string;
	readonly note: Note;
	readonly oldest: Note["createdAt"];
	readonly slot: number;
	readonly stage: Note["stage"];
}

function hasEnded({ stage }: Note) {
	return stage === "swept" || stage === "wiped" || stage === "refused";
}

// Everything that one person drew is one crate, and each text is one, so that the belt stays readable. On the page the newest comes first, and
// each has a slot of its own.
export function cratesOf(notes: readonly Note[]): readonly Crate[] {
	const groups = new Map<string, Note[]>();
	for (const note of notes) {
		const key = note.stage === "drawing" || note.strokes !== null ? `drawn-${note.by.id}` : `${note.id}`;
		groups.set(key, [...(groups.get(key) ?? []), note]);
	}
	let slots = 0;
	return [...groups].flatMap(([key, all]) => {
		const there = all.filter((note) => !hasEnded(note));
		const some = there.length > 0 ? there : all;
		const latest = some.find(({ stage }) => stage === "drawing") ?? some[0];
		if (latest === undefined) {
			return [];
		}
		const slot = slots;
		slots += latest.stage === "live" ? 1 : 0;
		return [{ count: there.length, key, note: latest, oldest: some.at(-1)?.createdAt ?? latest.createdAt, slot, stage: latest.stage }];
	});
}
