import { useShellQuery } from "#client/shellQuery.ts";

export function NoteCount() {
	const list = useShellQuery();
	if (list === undefined || !Array.isArray(list.data)) {
		return null;
	}
	return <output aria-label="Note count">{list.data.length} notes</output>;
}
