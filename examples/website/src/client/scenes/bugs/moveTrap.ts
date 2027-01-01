import {
	type Bug,
	easingFraction,
	type Garden,
	GROUND_Y,
	HIDDEN_TRAP_Y,
	interpolate,
	secondsSinceBite,
	TRAP_HEAD_SCALE,
	TRAP_X,
	type Trap,
} from "#client/scenes/bugs/Garden.ts";

const RISE_SECONDS = 0.3;
const SECONDS_UNTIL_REST = 0.5;
const LUNGE_SECONDS = 0.12;
const CHEW_SECONDS = 0.42;
const NEXT_LUNGE_AT_CHEW_SECONDS_LEFT = 0.35;
const WALKING_BUG_IN_REACH_MIN_X = TRAP_X - 44;
const JAW_LENGTH = 62 * TRAP_HEAD_SCALE;
const JAW_OPENS_AT_RISE_FRACTION = 0.4;
const JAW_CLOSING_SPEED = 6;
const RETURN_TO_REST_SPEED = 9;
const OPEN_JAW_ANGLE = 46;
const RESTING_JAW_ANGLE = 9;
const HEALTH_PER_EATEN_BUG = 0.2;

function swayingRestPosition(time: number) {
	return { x: TRAP_X - 14 + Math.sin(time * 1.7) * 5, y: GROUND_Y - 150 + Math.cos(time * 2.1) * 4 };
}

function findPrey(bugs: readonly Bug[]) {
	const bugsInReach = bugs.filter(({ activity, x }) => activity !== "falling" && (activity !== "walking" || x > WALKING_BUG_IN_REACH_MIN_X));
	return bugsInReach.toSorted((first, second) => second.x - first.x)[0];
}

function rise(trap: Trap, time: number): Trap {
	const fraction = Math.min(1, (time - trap.sentAt) / RISE_SECONDS);
	const overshootingFraction = 1 + 2.2 * (fraction - 1) ** 3 + 1.2 * (fraction - 1) ** 2;
	return {
		...trap,
		jawAngle: fraction < JAW_OPENS_AT_RISE_FRACTION ? 0 : OPEN_JAW_ANGLE,
		y: interpolate(HIDDEN_TRAP_Y, swayingRestPosition(time).y - 20, overshootingFraction),
	};
}

function restOrStartLunge(trap: Trap, garden: Garden, seconds: number): Trap {
	const { bugs, time } = garden;
	const chewSecondsLeft = CHEW_SECONDS - secondsSinceBite(garden);
	const prey = findPrey(bugs);
	if (prey !== undefined && chewSecondsLeft < NEXT_LUNGE_AT_CHEW_SECONDS_LEFT) {
		return { ...trap, isFacingLeft: prey.x < trap.x, lunge: { preyKey: prey.key, startedAt: time, startX: trap.x, startY: trap.y } };
	}
	const isChewing = chewSecondsLeft > 0;
	const restPosition = swayingRestPosition(time);
	const returnFraction = easingFraction(RETURN_TO_REST_SPEED, seconds);
	return {
		...trap,
		isFacingLeft: trap.isFacingLeft || (prey === undefined && !isChewing),
		jawAngle: isChewing
			? Math.abs(Math.sin(chewSecondsLeft * 22)) * 13
			: interpolate(trap.jawAngle, RESTING_JAW_ANGLE, easingFraction(JAW_CLOSING_SPEED, seconds)),
		x: interpolate(trap.x, restPosition.x, returnFraction),
		y: interpolate(trap.y, restPosition.y, returnFraction),
	};
}

function lungeAndBite(garden: Garden, trap: Trap, { startedAt, startX, startY }: NonNullable<Trap["lunge"]>, prey: Bug): Garden {
	const fraction = Math.min(1, (garden.time - startedAt) / LUNGE_SECONDS) ** 2;
	const headX = prey.x + (trap.isFacingLeft ? JAW_LENGTH : -JAW_LENGTH);
	const x = interpolate(startX, headX, fraction);
	const y = interpolate(startY, prey.y - 12, fraction);
	if (fraction < 1) {
		return { ...garden, trap: { ...trap, jawAngle: OPEN_JAW_ANGLE, x, y } };
	}
	return {
		...garden,
		biteCount: garden.biteCount + 1,
		bugs: garden.bugs.filter(({ key }) => key !== prey.key),
		lastBite: { at: garden.time, x: prey.x, y: prey.y - 14 },
		nextFixSign: prey.sign ?? garden.nextFixSign,
		targetHealth: Math.min(1, garden.targetHealth + HEALTH_PER_EATEN_BUG),
		trap: { ...trap, jawAngle: 0, lunge: null, x, y },
	};
}

// Moves the flytrap plant of the bugs scene by one frame. It shoots out of the ground, a little too far, and settles. From there it bites the bug
// that has come furthest to the right, one after the other. Each eaten bug raises the health of the flower that the bugs eat. If the bug carried a
// sign that says what is wrong with the code, the plant next shows the coding agent a note with the fix for it.
export function moveTrap(garden: Garden, seconds: number): Garden {
	const { bugs, time, trap } = garden;
	if (trap === null) {
		return garden;
	}
	if (time - trap.sentAt <= SECONDS_UNTIL_REST) {
		return { ...garden, trap: rise(trap, time) };
	}
	const { lunge } = trap;
	const prey = bugs.find(({ key }) => key === lunge?.preyKey);
	return lunge === null || prey === undefined
		? { ...garden, trap: restOrStartLunge(trap, garden, seconds) }
		: lungeAndBite(garden, trap, lunge, prey);
}
