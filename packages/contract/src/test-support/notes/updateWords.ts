import type { QueryUpdate } from "#queryUpdate.ts";
import { sentence } from "#test/notes/page.ts";

export function updateWords(update: QueryUpdate) {
	switch (update._tag) {
		case "Result":
			return String(update.value);
		case "QueryReadDenied":
			return sentence(update);
		case "Unchanged":
			return "nothing new";
		case "Synced":
			return `confirmed ${update.ids.join(", ")}`;
		default:
			return update._tag;
	}
}
