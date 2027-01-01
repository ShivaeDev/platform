import { type Bug, between, eased, GROUND, JAW, type Plot, TRAP_AT, type Trap, towards } from "#client/scenes/bugs/plot.ts";

const RISES = 0.3;
const BITES = 0.12;
const CHEWS = 0.42;
const GULPS = 0.63;
const NEAR = TRAP_AT - 44;

function rest(time: number) {
	return { x: TRAP_AT - 14 + Math.sin(time * 1.7) * 5, y: GROUND - 150 + Math.cos(time * 2.1) * 4 };
}

function preyOf(bugs: readonly Bug[]) {
	const near = bugs.filter(({ does, x }) => does !== "falls" && (does !== "walks" || x > NEAR));
	return near.toSorted((one, other) => other.x - one.x)[0];
}

// It shoots out of the ground a little too far and then settles.
function rises(trap: Trap, time: number): Trap {
	const way = between(0, trap.since / RISES, 1);
	const over = 1 + 2.2 * (way - 1) ** 3 + 1.2 * (way - 1) ** 2;
	const y = towards(GROUND + 40, rest(time).y - 20, over);
	return { ...trap, does: trap.since > 0.5 ? "rests" : "rises", opens: way < 0.4 ? 0 : 46, x: TRAP_AT, y };
}

function rests(trap: Trap, { bugs, time }: Plot, seconds: number): Trap {
	const prey = preyOf(bugs);
	if (prey !== undefined && trap.chews < 0.36) {
		return { ...trap, does: "bites", from: { x: trap.x, y: trap.y }, looksLeft: prey.x < trap.x, prey: prey.key, since: 0 };
	}
	const chews = Math.max(0, trap.chews - seconds);
	const place = rest(time);
	return {
		...trap,
		chews,
		looksLeft: prey === undefined && chews === 0 ? true : trap.looksLeft,
		opens: chews > 0 ? Math.abs(Math.sin(chews * 22)) * 13 : towards(trap.opens, 9, eased(6, seconds)),
		x: towards(trap.x, place.x, eased(9, seconds)),
		y: towards(trap.y, place.y, eased(9, seconds)),
	};
}

function bites(plot: Plot, trap: Trap, bug: Bug): Plot {
	const way = between(0, trap.since / BITES, 1) ** 2;
	const mouth = bug.x - (trap.looksLeft ? -1 : 1) * 62 * JAW;
	const next = { ...trap, opens: way < 1 ? 46 : 0, x: towards(trap.from.x, mouth, way), y: towards(trap.from.y, bug.y - 12, way) };
	if (way < 1) {
		return { ...plot, trap: next };
	}
	return {
		...plot,
		bangs: [...plot.bangs, { at: plot.time, key: bug.key, x: bug.x, y: bug.y - 14 }],
		bites: plot.bites + 1,
		bugs: plot.bugs.filter(({ key }) => key !== bug.key),
		nextFix: bug.sign ?? plot.nextFix,
		trap: { ...next, chews: CHEWS, does: "rests", gulps: 0, prey: null },
		wants: Math.min(1, plot.wants + 0.2),
	};
}

// Quality shoots up, looks for the bug that is furthest ahead, and eats one after the other.
export function hunted(plot: Plot, seconds: number): Plot {
	const trap = { ...plot.trap, gulps: Math.min(1, plot.trap.gulps + seconds / GULPS), since: plot.trap.since + seconds };
	if (trap.does === "hides") {
		return plot;
	}
	if (trap.does === "rises") {
		return { ...plot, trap: rises(trap, plot.time) };
	}
	const prey = trap.does === "bites" ? plot.bugs.find(({ key }) => key === trap.prey) : undefined;
	return prey === undefined ? { ...plot, trap: rests(trap, plot, seconds) } : bites(plot, trap, prey);
}
