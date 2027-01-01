import { isTheirs } from "#client/isTheirs.ts";
import type { Chalked } from "#client/sheet.ts";
import type { State } from "#client/state.ts";
import { type Heard, isNewSince, isOwn, ownLines, wallNow } from "#client/wallNow.ts";

type Model = typeof State.Type;

// The chalk of the day so far. All of it is new, and nobody can wipe it.
function inReplay(shown: Model["replayed"]): Chalked<never> {
	const { notes, over, rubs } = shown ?? { notes: [], over: new Map(), rubs: [] };
	return { isFresh: () => true, notes, openedAt: Number.POSITIVE_INFINITY, replays: true, rubs: over, wiped: rubs };
}

// What lies on the sheets, and the lines of this visitor that have come back from the server.
export function shownChalk<M>({ made, newest, openedAt, passes, replayed, replaying, rubs }: Model, wall: Heard, wipes: Chalked<M>["wipes"]) {
	const { arrived, others } = ownLines(wallNow(wall), made);
	if (replaying) {
		return { arrived, chalk: inReplay(replayed) };
	}
	const isNew = isNewSince(newest);
	const theirs = wall.rubs.filter(isTheirs(openedAt));
	const chalk: Chalked<M> = {
		isFresh: (note) => isNew(note) && !isOwn(made)(note),
		newRubs: theirs.filter((rub) => rub.rubbedAt.epochMilliseconds > openedAt),
		notes: others,
		openedAt,
		rubs,
		wiped: [...theirs, ...passes],
		wipes,
	};
	return { arrived, chalk };
}
