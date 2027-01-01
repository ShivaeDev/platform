// Whoever writes with a finger has a keyboard on the screen. It covers half the page, and its Enter has no Shift.
export function hasFinger() {
	return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
}
