import { useState, useSyncExternalStore } from "react";
import type { RegisteredSession } from "#client/module.ts";

function subscribeToNothing(): () => void {
	return () => undefined;
}

// React reads the server snapshot only while it hydrates the page the server sent, which is the signed-out page, so a session remembered on this device stays out of that render.
export function useSentPage(answered: RegisteredSession | null | undefined, redirectTo: string | undefined) {
	const hydrating = useSyncExternalStore(
		subscribeToNothing,
		() => false,
		() => true,
	);
	const session = hydrating ? undefined : answered;
	// The sent page stays beside the session's routes until they have rendered, so the visitor sees neither a blank page nor both at once. React leaves a page that is still hydrating alone only while it receives the same element, so it keeps its props until then.
	const [kept, keep] = useState(() => hydrating && redirectTo === undefined);
	if (kept && session === null) {
		keep(false);
	}
	return { kept, release: () => keep(false), session };
}
