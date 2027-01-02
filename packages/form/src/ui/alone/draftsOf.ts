import { Layer } from "effect";
import { type DraftSession, draftSession } from "@shivaedev/client/adapters/draftSession.ts";
import { openDrafts } from "@shivaedev/client/adapters/openDrafts.ts";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";

// Shared by everybody who uses this page, so that a removal and the next person's writes take turns.
export const pageDrafts = openDrafts(Layer.empty);
let current: DraftSession | undefined;

// A Layer for another person means that somebody signed in or out, so the text of the one before is removed.
export function draftsOf(person: string | null) {
	return Layer.sync(PersonDrafts, () => {
		if (typeof document === "undefined") {
			return undefined;
		}
		const next = person ? draftSession(person, pageDrafts) : undefined;
		if (current?.id !== next?.id) {
			current?.drop();
		}
		next?.sweep();
		current = next;
		return next;
	});
}
