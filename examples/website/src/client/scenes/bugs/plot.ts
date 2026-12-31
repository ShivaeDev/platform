import { Schema } from "effect";

export const GROUND = 320;
export const TRAP_AT = 176;
export const FLOWER_AT = 308;
export const AGENT_AT = 48;
export const STALK = 200;
const PETAL = 54;
export const JAW = 0.86;

const Spot = { x: Schema.Number, y: Schema.Number };

export const Bug = Schema.Struct({
	...Spot,
	does: Schema.Literals(["falls", "walks", "climbs", "eats"]),
	fallsBy: Schema.Number,
	key: Schema.Int,
	sign: Schema.NullOr(Schema.Int),
	slot: Schema.Int,
	turn: Schema.Number,
});

export const Trap = Schema.Struct({
	...Spot,
	chews: Schema.Number,
	does: Schema.Literals(["hides", "rises", "rests", "bites"]),
	from: Schema.Struct(Spot),
	gulps: Schema.Number,
	looksLeft: Schema.Boolean,
	opens: Schema.Number,
	prey: Schema.NullOr(Schema.Int),
	since: Schema.Number,
});

export const Plot = Schema.Struct({
	bangs: Schema.Array(Schema.Struct({ ...Spot, at: Schema.Number, key: Schema.Int })),
	batch: Schema.Int,
	bites: Schema.Int,
	bugs: Schema.Array(Bug),
	coming: Schema.Int,
	fix: Schema.NullOr(Schema.Struct({ at: Schema.Number, isLearnt: Schema.Boolean, sign: Schema.Int })),
	health: Schema.Number,
	learnt: Schema.Int,
	made: Schema.Int,
	next: Schema.Number,
	nextFix: Schema.NullOr(Schema.Int),
	sentAt: Schema.NullOr(Schema.Number),
	signs: Schema.Int,
	time: Schema.Number,
	trap: Trap,
	visits: Schema.Int,
	wants: Schema.Number,
});

export type Bug = typeof Bug.Type;
export type Trap = typeof Trap.Type;
export type Plot = typeof Plot.Type;

// What each bug has written on its sign, in two lines, and what Quality tells the agent once it has eaten it.
export const SIGNS = [
	{ fix: "Check who asks.", says: ["Anybody reads", "Alice’s list"] },
	{ fix: "Split it up.", says: ["10,000 lines", "in one file"] },
	{ fix: "Now.", says: ["“I’ll fix", "it later”"] },
	{ fix: "Report it.", says: ["It failed and", "told nobody"] },
	{ fix: "Write it once.", says: ["The same code", "five times"] },
	{ fix: "Test something.", says: ["A test that", "tests nothing"] },
] as const;

export function between(low: number, value: number, high: number) {
	return Math.min(high, Math.max(low, value));
}

export function towards(from: number, to: number, share: number) {
	return from + (to - from) * share;
}

// How far something gets when it slows down on its way. It is the same however many frames that takes.
export function eased(speed: number, seconds: number) {
	return 1 - Math.exp(-seconds * speed);
}

export function headOf(health: number) {
	const bend = (1 - health) ** 2;
	return { turn: -62 * bend, x: FLOWER_AT - 50 * bend, y: GROUND - STALK + 84 * bend };
}

const SEATS = [
	[-150, 0.95],
	[-35, 0.61],
	[-95, 1.02],
	[165, 0.8],
	[15, 0.5],
	[100, 0.9],
	[-120, 0.6],
	[-62, 0.62],
] as const;

export function seatOf(health: number, slot: number) {
	const head = headOf(health);
	const [angle, reach] = SEATS[slot] ?? SEATS[0];
	const way = ((angle + head.turn) * Math.PI) / 180;
	return {
		turn: angle > -90 && angle < 90 ? 18 : -18,
		x: head.x + Math.cos(way) * PETAL * reach,
		y: head.y + Math.sin(way) * PETAL * reach + 10,
	};
}

export function freeSlot(bugs: readonly Bug[]) {
	const taken = new Set(bugs.filter(({ does }) => does === "climbs" || does === "eats").map(({ slot }) => slot));
	const free = SEATS.findIndex((_, slot) => !taken.has(slot));
	return free === -1 ? 6 : free;
}
