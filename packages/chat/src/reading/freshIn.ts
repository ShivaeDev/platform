// What came behind the messages that were there. Older ones that somebody asks for are no news, and neither is another conversation.
export function freshIn(known: readonly string[], ids: readonly string[]): readonly string[] {
	const last = known.at(-1);
	if (last === undefined) {
		return ids;
	}
	return ids.includes(last) ? ids.slice(ids.indexOf(last) + 1) : [];
}
