import {
	type Bug,
	easingFraction,
	FLOWER_X,
	findFreeSeat,
	type Garden,
	interpolate,
	seatPosition,
	WALKING_BUG_Y,
} from "#client/scenes/bugs/Garden.ts";

const GRAVITY = 620;
const SIDEWAYS_FALL_SPEED = 62;
const WALK_SPEED = 88;
const STEM_REACHED_X = FLOWER_X - 44;
const SEAT_REACHED_DISTANCE = 14;
const HEALTH_EATEN_PER_SECOND = 0.045;
const DROOP_SPEED = 6;
const RECOVERY_SPEED = 3.5;
const MIN_HEALTH_WITHOUT_TRAP = 0.12;
const MIN_HEALTH_WITH_TRAP = 0.5;

function fall(bug: Bug, seconds: number): Bug {
	const fallSpeed = bug.fallSpeed + GRAVITY * seconds;
	const x = bug.x + SIDEWAYS_FALL_SPEED * seconds;
	const y = bug.y + fallSpeed * seconds;
	return y >= WALKING_BUG_Y ? { ...bug, activity: "walking", x, y: WALKING_BUG_Y } : { ...bug, fallSpeed, x, y };
}

function walk(bug: Bug, seconds: number, bugs: readonly Bug[]): Bug {
	const ownPace = 1 + (((bug.key * 7) % 5) - 2) * 0.07;
	const x = bug.x + WALK_SPEED * seconds * ownPace;
	return x > STEM_REACHED_X ? { ...bug, activity: "climbing", seat: findFreeSeat(bugs), x } : { ...bug, x };
}

function moveToSeat(bug: Bug, seconds: number, health: number): Bug {
	const seat = seatPosition(health, bug.seat);
	const isEating = bug.activity === "eating";
	const fraction = easingFraction(isEating ? 14 : 3.2, seconds);
	const x = interpolate(bug.x, seat.x, fraction);
	const y = interpolate(bug.y, seat.y, fraction);
	const hasReachedSeat = Math.hypot(x - seat.x, y - seat.y) < SEAT_REACHED_DISTANCE;
	return { ...bug, activity: isEating || hasReachedSeat ? "eating" : "climbing", angle: interpolate(bug.angle, seat.angle, fraction), x, y };
}

function moveBug(bug: Bug, seconds: number, bugs: readonly Bug[], health: number) {
	if (bug.activity === "falling") {
		return fall(bug, seconds);
	}
	return bug.activity === "walking" ? walk(bug, seconds, bugs) : moveToSeat(bug, seconds, health);
}

// Moves every bug of the scene by one frame: it falls out of the agent's laptop, walks right to the flower, climbs to a free seat on it and eats.
// Distances are in units of the drawing. The flower's health, from 0 to 1, follows `targetHealth` slowly, so it droops and recovers smoothly.
export function moveBugs(garden: Garden, seconds: number): Garden {
	const { bugs, targetHealth, trapSentAt } = garden;
	const healthSpeed = targetHealth > garden.health ? RECOVERY_SPEED : DROOP_SPEED;
	const health = interpolate(garden.health, targetHealth, easingFraction(healthSpeed, seconds));
	const eatingBugCount = bugs.filter(({ activity }) => activity === "eating").length;
	const minHealth = Math.min(targetHealth, trapSentAt === null ? MIN_HEALTH_WITHOUT_TRAP : MIN_HEALTH_WITH_TRAP);
	return {
		...garden,
		bugs: bugs.map((bug) => moveBug(bug, seconds, bugs, health)),
		health,
		targetHealth: Math.max(minHealth, targetHealth - eatingBugCount * seconds * HEALTH_EATEN_PER_SECOND),
	};
}
