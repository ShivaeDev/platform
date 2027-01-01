type Point = readonly [number, number];

const SEED_X_FACTOR = 7919;

// Looks random, from 0 up to 1, but follows from the seed and the index alone, so every visitor's browser paints the same drops and stars.
export function randomFraction(seed: number, index: number) {
	let hash = Math.trunc(seed + Math.imul(index + 1, 0x9e_37_79_b9));
	hash = Math.imul(hash ^ (hash >>> 16), 0x21_f0_aa_ad);
	hash = Math.imul(hash ^ (hash >>> 15), 0x73_5a_2d_97);
	return ((hash ^ (hash >>> 15)) >>> 0) / 2 ** 32;
}

export function randomSequence(seed: number, firstIndex: number) {
	return (offset: number) => randomFraction(seed, firstIndex + offset);
}

// The first point stays the same while a line grows, so what is already painted keeps its random numbers.
export function seedFromFirstPoint([[x, y] = [0, 0]]: readonly Point[]) {
	return Math.imul(Math.round(x), SEED_X_FACTOR) + Math.round(y);
}
