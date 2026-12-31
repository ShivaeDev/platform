import { JANITOR_COMES_AFTER_SECONDS } from "#modules/chalk/janitor.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

const WALK_MS = 10_000;

// The janitor's job starts to wait when a line begins, and for words once they are on the page.
function goesAt({ createdAt, liveAt, strokes }: Note) {
	const waitsSince = strokes === null ? (liveAt ?? createdAt) : createdAt;
	return waitsSince.epochMilliseconds + JANITOR_COMES_AFTER_SECONDS * 1000;
}

interface Timed {
	readonly left: number;
	readonly note: Note;
}

function isWalking({ left, note: { stage } }: Timed) {
	return stage === "swept" || (stage === "live" && left <= WALK_MS);
}

// Who still stands on the shelf at a moment, who walks to the janitor in its last seconds, and when the next one of all goes.
export function leaving(notes: readonly Note[], now: number) {
	const timed = notes.map((note) => ({ left: goesAt(note) - now, note }));
	const next = Math.min(...timed.filter(({ note }) => note.stage === "live").map(({ left }) => left));
	return {
		nextInSeconds: Number.isFinite(next) ? Math.max(0, Math.round(next / 1000)) : undefined,
		stays: timed.filter((one) => !isWalking(one)).map(({ note }) => note),
		walks: timed.filter(isWalking).map(({ left, note }) => ({ note, way: 1 - Math.min(1, Math.max(0, left / WALK_MS)) })),
	};
}
