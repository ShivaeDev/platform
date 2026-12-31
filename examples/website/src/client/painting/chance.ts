type Point = readonly [number, number];

// Chance that is the same in every window, so that everybody sees the same drops and stars.
export function chance(seed: number, index: number) {
	let bits = Math.trunc(seed + Math.imul(index + 1, 0x9e_37_79_b9));
	bits = Math.imul(bits ^ (bits >>> 16), 0x21_f0_aa_ad);
	bits = Math.imul(bits ^ (bits >>> 15), 0x73_5a_2d_97);
	return ((bits ^ (bits >>> 15)) >>> 0) / 4_294_967_296;
}

// Several chances for one place.
export function rolls(seed: number, first: number) {
	return (side: number) => chance(seed, first + side);
}

export function seedOf([[x, y] = [0, 0]]: readonly Point[]) {
	return Math.imul(Math.round(x), 7919) + Math.round(y);
}
