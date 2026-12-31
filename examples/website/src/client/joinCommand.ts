import { Effect } from "effect";
import { Command } from "effect/ui";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { PageMessage as Message } from "#client/PageMessage.ts";

export function joinCommand(session: AuthSession<RememberedSession | null, unknown>, becomeGuest: Effect.Effect<unknown, unknown>) {
	function join() {
		return Effect.andThen(becomeGuest, session.refresh);
	}
	return send(join, undefined).pipe(Command.match({ onFailure: () => Message.Joined(), onSuccess: () => Message.Joined() }));
}
