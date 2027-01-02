interface Insert {
	readonly inserts: string;
	readonly label: string;
}

export const IN_WORD = /[\p{L}\p{N}]/u;

// What was taken stays as it is while somebody writes on behind it, or Enter would take it again in place of sending the text. One name may begin
// another, such as "@Ada" and "@Ada Smith", and then the longer one is still to be had.
function isTaken(all: readonly Insert[], here: string) {
	const whole = all.filter(
		({ inserts }) => here.startsWith(inserts) && !(IN_WORD.test(inserts.slice(-1)) && IN_WORD.test(here.charAt(inserts.length))),
	);
	const isLonger = all.some(({ inserts }) => inserts.length > here.length && inserts.startsWith(here));
	return whole.some(({ inserts }) => !isLonger || inserts === here.trim());
}

// A list that stayed open after "Thanks @Ada." would take the full stop away with the next Enter. A name may hold one too, such as "J. Smith".
function isEnded(all: readonly Insert[], here: string, written: string) {
	const isIn = all.some(
		(each) => each.inserts.toLowerCase().startsWith(here.toLowerCase()) || each.label.toLowerCase().includes(written.toLowerCase()),
	);
	return /\p{P}\s*$/u.test(written) && !isIn;
}

export function isDone(all: readonly Insert[], here: string, written: string) {
	return isTaken(all, here) || isEnded(all, here, written);
}
