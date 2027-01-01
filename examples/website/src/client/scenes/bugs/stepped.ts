import { crawled } from "#client/scenes/bugs/crawled.ts";
import { hunted } from "#client/scenes/bugs/hunted.ts";
import { AGENT_AT, type Bug, eased, GROUND, type Plot, SIGNS, TRAP_AT, towards } from "#client/scenes/bugs/plot.ts";

const BY_ITSELF = 14;
const MOST = 16;

function eater(slot: number): Bug {
	return { does: "eats", fallsBy: 0, key: -1 - slot, sign: null, slot, turn: 0, x: 300, y: 130 };
}

export const START: Plot = {
	bangs: [],
	batch: 3,
	bites: 0,
	bugs: [eater(0), eater(2), eater(3), { ...eater(4), does: "walks", sign: 0, x: 120, y: GROUND + 2 }],
	coming: 0,
	fix: null,
	health: 0.85,
	learnt: 0,
	made: 0,
	next: 1,
	nextFix: null,
	sentAt: null,
	signs: 1,
	time: 0,
	trap: { chews: 0, does: "hides", from: { x: 0, y: 0 }, gulps: 1, looksLeft: true, opens: 0, prey: null, since: 0, x: TRAP_AT, y: GROUND + 40 },
	visits: 2,
	wants: 0.85,
};

function writes(plot: Plot, isSigned: boolean, pause: number): Plot {
	const { bugs, made, signs, time } = plot;
	const sign = isSigned ? signs % SIGNS.length : null;
	const bug: Bug = { does: "falls", fallsBy: -150, key: made, sign, slot: 0, turn: 0, x: AGENT_AT + 51, y: GROUND - 26 };
	return { ...plot, bugs: [...bugs, bug], made: made + 1, next: time + pause, signs: isSigned ? signs + 1 : signs };
}

export function sent(plot: Plot): Plot {
	const { sentAt, time, trap } = plot;
	return sentAt === null ? { ...plot, next: time + 5, sentAt: time, trap: { ...trap, does: "rises", since: 0 } } : plot;
}

export function flooded(plot: Plot): Plot {
	const { batch, bugs, coming, time } = plot;
	return { ...plot, batch: Math.min(12, batch + 3), coming: Math.min(MOST - bugs.length, coming + batch), next: time, visits: 0 };
}

function brought(plot: Plot): Plot {
	const { bugs, coming, fix, next, sentAt, time, visits } = plot;
	if (time < next) {
		return plot;
	}
	if (sentAt === null) {
		return bugs.length < 5 ? writes(plot, true, 1.7) : plot;
	}
	if (coming > 0) {
		return {
			...writes(
				plot,
				bugs.every(({ sign }) => sign === null),
				0.11,
			),
			coming: coming - 1,
		};
	}
	return visits > 0 && bugs.length === 0 && fix === null ? { ...writes(plot, true, 4), visits: visits - 1 } : plot;
}

// The sign of an eaten bug comes back struck through, with the answer below it. The agent has learnt it a moment later.
function told(plot: Plot): Plot {
	const { fix, learnt, nextFix, time } = plot;
	const age = fix === null ? Number.POSITIVE_INFINITY : time - fix.at;
	if (nextFix !== null && age > 1.7) {
		return { ...plot, fix: { at: time, isLearnt: false, sign: nextFix }, nextFix: null };
	}
	if (fix === null || age > 2.4) {
		return { ...plot, fix: null };
	}
	return age > 0.9 && !fix.isLearnt ? { ...plot, fix: { ...fix, isLearnt: true }, learnt: learnt + 1 } : plot;
}

export function stepped(before: Plot, seconds: number): Plot {
	const time = before.time + seconds;
	const { bangs, health, sentAt, wants } = before;
	const plot = {
		...before,
		bangs: bangs.filter(({ at }) => time - at < 0.17),
		health: towards(health, wants, eased(wants > health ? 3.5 : 6, seconds)),
		time,
	};
	const now = sentAt === null && time > BY_ITSELF ? sent(plot) : brought(plot);
	return told(hunted(crawled(now, seconds), seconds));
}

const FRAME = 1 / 30;

// What the scene looks like some seconds later, for who wants to see nothing move.
export function skipped(plot: Plot, seconds: number): Plot {
	let next = plot;
	for (let passed = 0; passed < seconds; passed += FRAME) {
		next = stepped(next, FRAME);
	}
	return next;
}
