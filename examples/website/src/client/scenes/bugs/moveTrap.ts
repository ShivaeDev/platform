import { Number as Num } from "effect";
import {
	type Bug,
	easingFraction,
	type Garden,
	GROUND_Y,
	HIDDEN_TRAP,
	interpolate,
	TRAP_HEAD_SCALE,
	TRAP_X,
	type Trap,
} from "#client/scenes/bugs/Garden.ts";

const RISE_SECONDS = 0.3;
const SECONDS_UNTIL_REST = 0.5;
const BITE_SECONDS = 0.12;
const CHEW_SECONDS = 0.42;
const NEXT_BITE_AT_CHEW_SECONDS_LEFT = 0.36;
const SWALLOW_SECONDS = 0.63;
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

function fractionOf(seconds: number, duration: number) {
	return Num.clamp(seconds / duration, { maximum: 1, minimum: 0 });
}

function rise(trap: Trap, time: number): Trap {
	const fraction = fractionOf(trap.secondsIntoMove, RISE_SECONDS);
	const overshootingFraction = 1 + 2.2 * (fraction - 1) ** 3 + 1.2 * (fraction - 1) ** 2;
	return {
		...trap,
		activity: trap.secondsIntoMove > SECONDS_UNTIL_REST ? "resting" : "rising",
		jawAngle: fraction < JAW_OPENS_AT_RISE_FRACTION ? 0 : OPEN_JAW_ANGLE,
		x: TRAP_X,
		y: interpolate(HIDDEN_TRAP.y, swayingRestPosition(time).y - 20, overshootingFraction),
	};
}

function chewingJawAngle(chewSecondsLeft: number) {
	return Math.abs(Math.sin(chewSecondsLeft * 22)) * 13;
}

function chewRestOrStartBite(trap: Trap, { bugs, time }: Garden, seconds: number): Trap {
	const prey = findPrey(bugs);
	if (prey !== undefined && trap.chewSecondsLeft < NEXT_BITE_AT_CHEW_SECONDS_LEFT) {
		const biteStart = { x: trap.x, y: trap.y };
		return { ...trap, activity: "biting", biteStart, isFacingLeft: prey.x < trap.x, preyKey: prey.key, secondsIntoMove: 0 };
	}
	const chewSecondsLeft = Math.max(0, trap.chewSecondsLeft - seconds);
	const isChewing = chewSecondsLeft > 0;
	const isIdle = prey === undefined && !isChewing;
	const restPosition = swayingRestPosition(time);
	return {
		...trap,
		chewSecondsLeft,
		isFacingLeft: isIdle || trap.isFacingLeft,
		jawAngle: isChewing
			? chewingJawAngle(chewSecondsLeft)
			: interpolate(trap.jawAngle, RESTING_JAW_ANGLE, easingFraction(JAW_CLOSING_SPEED, seconds)),
		x: interpolate(trap.x, restPosition.x, easingFraction(RETURN_TO_REST_SPEED, seconds)),
		y: interpolate(trap.y, restPosition.y, easingFraction(RETURN_TO_REST_SPEED, seconds)),
	};
}

function bite(garden: Garden, trap: Trap, prey: Bug): Garden {
	const fraction = fractionOf(trap.secondsIntoMove, BITE_SECONDS) ** 2;
	const headX = prey.x + (trap.isFacingLeft ? JAW_LENGTH : -JAW_LENGTH);
	const x = interpolate(trap.biteStart.x, headX, fraction);
	const y = interpolate(trap.biteStart.y, prey.y - 12, fraction);
	if (fraction < 1) {
		return { ...garden, trap: { ...trap, jawAngle: OPEN_JAW_ANGLE, x, y } };
	}
	return {
		...garden,
		biteCount: garden.biteCount + 1,
		biteFlashes: [...garden.biteFlashes, { bittenAt: garden.time, key: prey.key, x: prey.x, y: prey.y - 14 }],
		bugs: garden.bugs.filter(({ key }) => key !== prey.key),
		nextFixSignIndex: prey.signIndex ?? garden.nextFixSignIndex,
		targetHealth: Math.min(1, garden.targetHealth + HEALTH_PER_EATEN_BUG),
		trap: { ...trap, activity: "resting", chewSecondsLeft: CHEW_SECONDS, jawAngle: 0, preyKey: null, swallowedFraction: 0, x, y },
	};
}

// Moves the flytrap plant of the bugs scene by one frame. It shoots out of the ground, a little too far, and settles. From there it bites the bug
// that has come furthest to the right, one after the other. Each eaten bug raises the health of the flower that the bugs eat. If the bug carried a
// sign that says what is wrong with the code, the plant next shows the coding agent a note with the fix for it.
export function moveTrap(garden: Garden, seconds: number): Garden {
	if (garden.trap.activity === "hidden") {
		return garden;
	}
	const trap = {
		...garden.trap,
		secondsIntoMove: garden.trap.secondsIntoMove + seconds,
		swallowedFraction: Math.min(1, garden.trap.swallowedFraction + seconds / SWALLOW_SECONDS),
	};
	if (trap.activity === "rising") {
		return { ...garden, trap: rise(trap, garden.time) };
	}
	const prey = trap.activity === "biting" ? garden.bugs.find(({ key }) => key === trap.preyKey) : undefined;
	return prey === undefined ? { ...garden, trap: chewRestOrStartBite(trap, garden, seconds) } : bite(garden, trap, prey);
}
