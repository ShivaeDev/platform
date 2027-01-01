import { AGENT_X, BUG_SIGNS, type Bug, type Garden, GROUND_Y, HIDDEN_TRAP_Y, TRAP_X, WALKING_BUG_Y } from "#client/scenes/bugs/Garden.ts";
import { moveBugs } from "#client/scenes/bugs/move.ts";
import { moveTrap } from "#client/scenes/bugs/moveTrap.ts";

const TRAP_COMES_BY_ITSELF_AFTER_SECONDS = 14;
const MAX_BUGS_BEFORE_TRAP = 5;
const MAX_BUGS = 16;
const MAX_WAVE_SIZE = 12;
const WAVE_GROWTH = 3;
const SECONDS_BETWEEN_BUGS_BEFORE_TRAP = 1.7;
const SECONDS_BETWEEN_WAVE_BUGS = 0.11;
const SECONDS_BETWEEN_SINGLE_BUGS = 4;
const SECONDS_WITHOUT_NEW_BUGS_AFTER_TRAP = 5;
const FIX_NOTE_REPLACED_AFTER_SECONDS = 1.7;
const FIX_NOTE_HIDDEN_AFTER_SECONDS = 2.4;
const FAST_FORWARD_FRAME_SECONDS = 1 / 30;

function bugEatingFlower(seat: number): Bug {
	const keyBelowWrittenBugs = -1 - seat;
	return { activity: "eating", angle: 0, fallSpeed: 0, key: keyBelowWrittenBugs, seat, sign: null, x: 300, y: 130 };
}

export const INITIAL_GARDEN: Garden = {
	biteCount: 0,
	bugs: [
		bugEatingFlower(0),
		bugEatingFlower(2),
		bugEatingFlower(3),
		{ ...bugEatingFlower(4), activity: "walking", sign: BUG_SIGNS[0], x: 120, y: WALKING_BUG_Y },
	],
	fixNote: null,
	fixNoteCount: 0,
	health: 0.85,
	lastBite: null,
	nextBugAt: 1,
	nextFixSign: null,
	nextWaveSize: 3,
	singleBugsLeft: 2,
	targetHealth: 0.85,
	time: 0,
	trap: null,
	waveBugsLeft: 0,
	writtenBugCount: 0,
	writtenSignCount: 1,
};

function writeBug(garden: Garden, hasSign: boolean): Garden {
	const { bugs, writtenBugCount, writtenSignCount } = garden;
	const bug: Bug = {
		activity: "falling",
		angle: 0,
		fallSpeed: -150,
		key: writtenBugCount,
		seat: 0,
		sign: hasSign ? (BUG_SIGNS[writtenSignCount % BUG_SIGNS.length] ?? null) : null,
		x: AGENT_X + 51,
		y: GROUND_Y - 26,
	};
	return {
		...garden,
		bugs: [...bugs, bug],
		writtenBugCount: writtenBugCount + 1,
		writtenSignCount: hasSign ? writtenSignCount + 1 : writtenSignCount,
	};
}

export function sendTrap(garden: Garden): Garden {
	if (garden.trap !== null) {
		return garden;
	}
	return {
		...garden,
		nextBugAt: garden.time + SECONDS_WITHOUT_NEW_BUGS_AFTER_TRAP,
		trap: { isFacingLeft: true, jawAngle: 0, lunge: null, sentAt: garden.time, x: TRAP_X, y: HIDDEN_TRAP_Y },
	};
}

export function addBugWave(garden: Garden): Garden {
	const { bugs, nextWaveSize, time, waveBugsLeft } = garden;
	return {
		...garden,
		nextBugAt: time,
		nextWaveSize: Math.min(MAX_WAVE_SIZE, nextWaveSize + WAVE_GROWTH),
		singleBugsLeft: 0,
		waveBugsLeft: Math.min(MAX_BUGS - bugs.length, waveBugsLeft + nextWaveSize),
	};
}

// Until the trap is sent, the agent keeps up to five bugs in the scene. After that it writes two more, one at a time, and then only the waves that
// the visitor asks for. A bug can carry a sign that says what is wrong with the code. The bugs of a wave walk too close together for more than one
// sign.
function writeDueBug(garden: Garden): Garden {
	const { bugs, fixNote, nextBugAt, singleBugsLeft, time, trap, waveBugsLeft } = garden;
	if (time < nextBugAt) {
		return garden;
	}
	if (trap === null) {
		return bugs.length < MAX_BUGS_BEFORE_TRAP ? { ...writeBug(garden, true), nextBugAt: time + SECONDS_BETWEEN_BUGS_BEFORE_TRAP } : garden;
	}
	if (waveBugsLeft > 0) {
		const hasSign = bugs.every(({ sign }) => sign === null);
		return { ...writeBug(garden, hasSign), nextBugAt: time + SECONDS_BETWEEN_WAVE_BUGS, waveBugsLeft: waveBugsLeft - 1 };
	}
	const isGardenQuiet = bugs.length === 0 && fixNote === null;
	return singleBugsLeft > 0 && isGardenQuiet
		? { ...writeBug(garden, true), nextBugAt: time + SECONDS_BETWEEN_SINGLE_BUGS, singleBugsLeft: singleBugsLeft - 1 }
		: garden;
}

function updateFixNote(garden: Garden): Garden {
	const { fixNote, fixNoteCount, nextFixSign, time } = garden;
	const secondsShown = fixNote === null ? Number.POSITIVE_INFINITY : time - fixNote.shownAt;
	if (nextFixSign !== null && secondsShown > FIX_NOTE_REPLACED_AFTER_SECONDS) {
		return { ...garden, fixNote: { shownAt: time, sign: nextFixSign }, fixNoteCount: fixNoteCount + 1, nextFixSign: null };
	}
	return secondsShown > FIX_NOTE_HIDDEN_AFTER_SECONDS ? { ...garden, fixNote: null } : garden;
}

// Moves the bugs scene on by one frame. A coding agent writes bugs, which eat a flower, the visitor's app, until a flytrap plant comes and eats them.
// The sign of an eaten bug then turns into a fix note, from which the agent learns how to avoid that bug. `moveTrap` picks the next note.
export function advanceGarden(garden: Garden, frameSeconds: number): Garden {
	const gardenAtNewTime = { ...garden, time: garden.time + frameSeconds };
	const isTrapDue = garden.trap === null && gardenAtNewTime.time > TRAP_COMES_BY_ITSELF_AFTER_SECONDS;
	const gardenWithArrivals = isTrapDue ? sendTrap(gardenAtNewTime) : writeDueBug(gardenAtNewTime);
	return updateFixNote(moveTrap(moveBugs(gardenWithArrivals, frameSeconds), frameSeconds));
}

export function fastForwardGarden(garden: Garden, seconds: number): Garden {
	let advanced = garden;
	for (let passedSeconds = 0; passedSeconds < seconds; passedSeconds += FAST_FORWARD_FRAME_SECONDS) {
		advanced = advanceGarden(advanced, FAST_FORWARD_FRAME_SECONDS);
	}
	return advanced;
}
