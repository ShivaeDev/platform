// Effect makes an id in an Effect, and `update` of a component runs none, though a press sends its message at once.
export function newId() {
	return crypto.randomUUID();
}
