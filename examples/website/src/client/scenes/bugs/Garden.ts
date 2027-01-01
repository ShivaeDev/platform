import { Schema } from "effect";

export const GROUND_Y = 320;
export const WALKING_BUG_Y = GROUND_Y + 2;
export const AGENT_X = 48;
export const FLOWER_X = 308;
export const STEM_HEIGHT = 200;
const PETAL_LENGTH = 54;
export const TRAP_X = 176;
export const HIDDEN_TRAP_Y = GROUND_Y + 40;
export const TRAP_HEAD_SCALE = 0.86;

const Position = { x: Schema.Number, y: Schema.Number };

const Sign = Schema.Struct({ advice: Schema.String, problemLines: Schema.Array(Schema.String) });

export const Bug = Schema.Struct({
	...Position,
	activity: Schema.Literals(["falling", "walking", "climbing", "eating"]),
	angle: Schema.Number,
	fallSpeed: Schema.Number,
	key: Schema.Int,
	seat: Schema.Int,
	sign: Schema.NullOr(Sign),
});

export const Trap = Schema.Struct({
	...Position,
	isFacingLeft: Schema.Boolean,
	jawAngle: Schema.Number,
	lunge: Schema.NullOr(Schema.Struct({ preyKey: Schema.Int, startedAt: Schema.Number, startX: Schema.Number, startY: Schema.Number })),
	sentAt: Schema.Number,
});

// Everything that moves in the bugs scene. An agent writes bugs, and they walk to a flower, which stands for the visitor's app, and eat it. The trap
// is a flytrap plant that stands for Platform's package Quality: it eats the bugs, and each fix note it shows the agent grows a leaf on the flower.
// Positions are in units of the viewBox in Bugs.ts, angles in degrees, times in seconds since the start, and health goes from 0 to 1.
export const Garden = Schema.Struct({
	biteCount: Schema.Int,
	bugs: Schema.Array(Bug),
	fixNote: Schema.NullOr(Schema.Struct({ shownAt: Schema.Number, sign: Sign })),
	fixNoteCount: Schema.Int,
	health: Schema.Number,
	lastBite: Schema.NullOr(Schema.Struct({ ...Position, at: Schema.Number })),
	nextBugAt: Schema.Number,
	nextFixSign: Schema.NullOr(Sign),
	nextWaveSize: Schema.Int,
	singleBugsLeft: Schema.Int,
	targetHealth: Schema.Number,
	time: Schema.Number,
	trap: Schema.NullOr(Trap),
	waveBugsLeft: Schema.Int,
	writtenBugCount: Schema.Int,
	writtenSignCount: Schema.Int,
});

export type Bug = typeof Bug.Type;
export type Sign = typeof Sign.Type;
export type Trap = typeof Trap.Type;
export type Garden = typeof Garden.Type;

export const BUG_SIGNS = [
	{ advice: "Check who asks.", problemLines: ["Anybody reads", "Alice’s list"] },
	{ advice: "Split it up.", problemLines: ["10,000 lines", "in one file"] },
	{ advice: "Now.", problemLines: ["“I’ll fix", "it later”"] },
	{ advice: "Report it.", problemLines: ["It failed and", "told nobody"] },
	{ advice: "Write it once.", problemLines: ["The same code", "five times"] },
	{ advice: "Test something.", problemLines: ["A test that", "tests nothing"] },
] as const;

export function secondsSinceBite({ lastBite, time }: Garden) {
	return lastBite === null ? Number.POSITIVE_INFINITY : time - lastBite.at;
}

export function interpolate(from: number, to: number, fraction: number) {
	return from + (to - from) * fraction;
}

// The fraction of the remaining distance that something covers in this time when it slows down towards its target. Many short frames and a few long
// ones add up to the same movement.
export function easingFraction(speed: number, seconds: number) {
	return 1 - Math.exp(-seconds * speed);
}

export function flowerHeadPosition(health: number) {
	const droop = (1 - health) ** 2;
	return { angle: -62 * droop, x: FLOWER_X - 50 * droop, y: GROUND_Y - STEM_HEIGHT + 84 * droop };
}

const SEATS_ON_FLOWER = [
	{ angle: -150, petalLengths: 0.95 },
	{ angle: -35, petalLengths: 0.61 },
	{ angle: -95, petalLengths: 1.02 },
	{ angle: 165, petalLengths: 0.8 },
	{ angle: 15, petalLengths: 0.5 },
	{ angle: 100, petalLengths: 0.9 },
	{ angle: -120, petalLengths: 0.6 },
	{ angle: -62, petalLengths: 0.62 },
] as const;

export function seatPosition(health: number, seat: number) {
	const head = flowerHeadPosition(health);
	const { angle, petalLengths } = SEATS_ON_FLOWER[seat] ?? SEATS_ON_FLOWER[0];
	const radians = ((angle + head.angle) * Math.PI) / 180;
	const distance = PETAL_LENGTH * petalLengths;
	const isOnRightSide = angle > -90 && angle < 90;
	return {
		angle: isOnRightSide ? 18 : -18,
		x: head.x + Math.cos(radians) * distance,
		y: head.y + Math.sin(radians) * distance + 10,
	};
}

export function isOnFlower({ activity }: Bug) {
	return activity === "climbing" || activity === "eating";
}

export function findFreeSeat(bugs: readonly Bug[]) {
	const takenSeats = new Set(bugs.filter(isOnFlower).map(({ seat }) => seat));
	return SEATS_ON_FLOWER.findIndex((_, seat) => !takenSeats.has(seat));
}
