import { Effect, Option } from "effect";
import { Command, Component } from "effect/ui";
import { send } from "@shivaedev/client/ui/send.ts";
import type { AskedCode } from "@shivaedev/identity/mailedCode.ts";
import { actions } from "#account.ts";

function readAsked() {
	return Effect.flatMap(actions, (own) => Effect.map(own.askedCode, Option.getOrNull));
}

// A phone closes the page while its owner reads the mail. Every place with the field for the code goes on from here.
export function askedBefore<M>(onRead: (asked: AskedCode | null) => M) {
	return send(readAsked).pipe(Command.match({ onFailure: () => Component.noop, onSuccess: onRead }));
}
