import { AGENT_X, BUG_SIGNS, type Bug, type Garden, GROUND_Y, HIDDEN_TRAP, WALKING_BUG_Y } from "#client/scenes/bugs/Garden.ts";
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
const BITE_FLASH_SECONDS = 0.17;
const FIX_LEARNT_AFTER_SECONDS = 0.9;
const FIX_NOTE_REPLACED_AFTER_SECONDS = 1.7;
const FIX_NOTE_HIDDEN_AFTER_SECONDS = 2.4;
const FAST_FORWARD_FRAME_SECONDS = 1 / 30;

function bugEatingFlower(seat: number): Bug {
	const keyBelowWrittenBugs = -1 - seat;
	return { activity: "eating", angle: 0, fallSpeed: 0, key: keyBelowWrittenBugs, seat, signIndex: null, x: 300, y: 130 };
}

export const INITIAL_GARDEN: Garden = {
	biteCount: 0,
	biteFlashes: [],
	bugs: [
		bugEatingFlower(0),
		bugEatingFlower(2),
		bugEatingFlower(3),
		{ ...bugEatingFlower(4), activity: "walking", signIndex: 0, x: 120, y: WALKING_BUG_Y },
	],
	fixNote: null,
	health: 0.85,
	learntFixCount: 0,
	nextBugAt: 1,
	nextFixSignIndex: null,
	nextWaveSize: 3,
	singleBugsLeft: 2,
	targetHealth: 0.85,
	time: 0,
	trap: HIDDEN_TRAP,
	trapSentAt: null,
	waveBugsLeft: 0,
	writtenBugCount: 0,
	writtenSignCount: 1,
};

function writeBug(garden: Garden, { hasSign, secondsToNextBug }: { readonly hasSign: boolean; readonly secondsToNextBug: number }): Garden {
	const { bugs, time, writtenBugCount, writtenSignCount } = garden;
	const bug: Bug = {
		activity: "falling",
		angle: 0,
		fallSpeed: -150,
		key: writtenBugCount,
		seat: 0,
		signIndex: hasSign ? writtenSignCount % BUG_SIGNS.length : null,
		x: AGENT_X + 51,
		y: GROUND_Y - 26,
	};
	return {
		...garden,
		bugs: [...bugs, bug],
		nextBugAt: time + secondsToNextBug,
		writtenBugCount: writtenBugCount + 1,
		writtenSignCount: hasSign ? writtenSignCount + 1 : writtenSignCount,
	};
}

export function sendTrap(garden: Garden): Garden {
	const { time, trap, trapSentAt } = garden;
	return trapSentAt === null
		? {
				...garden,
				nextBugAt: time + SECONDS_WITHOUT_NEW_BUGS_AFTER_TRAP,
				trap: { ...trap, activity: "rising", secondsIntoMove: 0 },
				trapSentAt: time,
			}
		: garden;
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
	const { bugs, fixNote, nextBugAt, singleBugsLeft, time, trapSentAt, waveBugsLeft } = garden;
	if (time < nextBugAt) {
		return garden;
	}
	if (trapSentAt === null) {
		return bugs.length < MAX_BUGS_BEFORE_TRAP ? writeBug(garden, { hasSign: true, secondsToNextBug: SECONDS_BETWEEN_BUGS_BEFORE_TRAP }) : garden;
	}
	if (waveBugsLeft > 0) {
		const hasSign = bugs.every(({ signIndex }) => signIndex === null);
		return { ...writeBug(garden, { hasSign, secondsToNextBug: SECONDS_BETWEEN_WAVE_BUGS }), waveBugsLeft: waveBugsLeft - 1 };
	}
	const isGardenQuiet = bugs.length === 0 && fixNote === null;
	return singleBugsLeft > 0 && isGardenQuiet
		? { ...writeBug(garden, { hasSign: true, secondsToNextBug: SECONDS_BETWEEN_SINGLE_BUGS }), singleBugsLeft: singleBugsLeft - 1 }
		: garden;
}

function updateFixNote(garden: Garden): Garden {
	const { fixNote, learntFixCount, nextFixSignIndex, time } = garden;
	const secondsShown = fixNote === null ? Number.POSITIVE_INFINITY : time - fixNote.shownAt;
	if (nextFixSignIndex !== null && secondsShown > FIX_NOTE_REPLACED_AFTER_SECONDS) {
		return { ...garden, fixNote: { isLearnt: false, shownAt: time, signIndex: nextFixSignIndex }, nextFixSignIndex: null };
	}
	if (fixNote === null || secondsShown > FIX_NOTE_HIDDEN_AFTER_SECONDS) {
		return { ...garden, fixNote: null };
	}
	return secondsShown > FIX_LEARNT_AFTER_SECONDS && !fixNote.isLearnt
		? { ...garden, fixNote: { ...fixNote, isLearnt: true }, learntFixCount: learntFixCount + 1 }
		: garden;
}

// Moves the bugs scene on by one frame. A coding agent writes bugs, which eat a flower, the visitor's app, until a flytrap plant comes and eats them.
// The sign of an eaten bug then turns into a fix note, from which the agent learns how to avoid that bug. `moveTrap` picks the next note.
export function advanceGarden(garden: Garden, frameSeconds: number): Garden {
	const { biteFlashes, trapSentAt } = garden;
	const time = garden.time + frameSeconds;
	const gardenAtNewTime = {
		...garden,
		biteFlashes: biteFlashes.filter(({ bittenAt }) => time - bittenAt < BITE_FLASH_SECONDS),
		time,
	};
	const isTrapDue = trapSentAt === null && time > TRAP_COMES_BY_ITSELF_AFTER_SECONDS;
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
