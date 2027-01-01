import { type Bug, eased, FLOWER_AT, freeSlot, GROUND, type Plot, seatOf, towards } from "#client/scenes/bugs/plot.ts";

const STEPS = 88;
const FEET = GROUND + 2;

function falls(bug: Bug, seconds: number): Bug {
	const fallsBy = bug.fallsBy + 620 * seconds;
	const y = bug.y + fallsBy * seconds;
	const x = bug.x + 62 * seconds;
	return y >= FEET ? { ...bug, does: "walks", x, y: FEET } : { ...bug, fallsBy, x, y };
}

function walks(bug: Bug, seconds: number, bugs: readonly Bug[]): Bug {
	const x = bug.x + STEPS * seconds * (1 + (((bug.key * 7) % 5) - 2) * 0.07);
	return x > FLOWER_AT - 44 ? { ...bug, does: "climbs", slot: freeSlot(bugs), x } : { ...bug, x };
}

function holds(bug: Bug, seconds: number, health: number): Bug {
	const seat = seatOf(health, bug.slot);
	const share = eased(bug.does === "eats" ? 14 : 3.2, seconds);
	const [x, y] = [towards(bug.x, seat.x, share), towards(bug.y, seat.y, share)];
	const isThere = bug.does === "eats" || Math.hypot(x - seat.x, y - seat.y) < 14;
	return { ...bug, does: isThere ? "eats" : "climbs", turn: towards(bug.turn, seat.turn, share), x, y };
}

function crawls(bug: Bug, seconds: number, { bugs, health }: Plot) {
	if (bug.does === "falls") {
		return falls(bug, seconds);
	}
	return bug.does === "walks" ? walks(bug, seconds, bugs) : holds(bug, seconds, health);
}

// Bugs fall out of the agent's computer, walk to the flower, climb it and eat. A flower with Quality beside it never loses more than half.
export function crawled(plot: Plot, seconds: number): Plot {
	const eaters = plot.bugs.filter(({ does }) => does === "eats").length;
	const least = plot.sentAt === null ? 0.12 : 0.5;
	return {
		...plot,
		bugs: plot.bugs.map((bug) => crawls(bug, seconds, plot)),
		wants: Math.max(Math.min(least, plot.wants), plot.wants - eaters * seconds * 0.045),
	};
}
