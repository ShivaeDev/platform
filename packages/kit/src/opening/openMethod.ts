// Effect's dialog focuses its first field, which on a phone opens the keyboard over it, unless it hears that a finger opened it. A page that opens one from its state has no press to tell of.
export function openMethod() {
	return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? "touch" : undefined;
}
