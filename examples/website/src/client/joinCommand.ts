import { Effect } from "effect";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";

export function joinCommand(session: AuthSession<RememberedSession | null, unknown>, becomeGuest: Effect.Effect<unknown, unknown>) {
	return sends(
		{ name: "join", run: () => Effect.andThen(becomeGuest, session.refresh) },
		{ onFailure: () => Message.Joined(), onSuccess: () => Message.Joined() },
	);
}
