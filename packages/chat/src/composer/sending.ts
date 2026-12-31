import { Predicate } from "effect";
import { Command, type View } from "effect/ui";
import { messageOf } from "@shivaedev/kit/pressing/messageOf.ts";
import type { SendWithItsInput } from "@shivaedev/kit/pressing/Pressing.ts";
import { ComposerMessage } from "#composer/Message.ts";

type Sends = SendWithItsInput<unknown, never>;

interface Sending {
	readonly id: string;
	readonly onDone: View.Handler<unknown, unknown> | undefined;
}

function wordsOf(error: unknown) {
	return Predicate.hasProperty(error, "message") && Predicate.isString(error.message) ? error.message : "This could not be sent. Try again.";
}

// `onDone` is the one of the press, so it knows what went out and not what came since. `asks`: what could not be sent stands in the box again,
// so the corner has no Retry for it.
export function sending(command: Sends, { id, onDone }: Sending): Command.Command<unknown> {
	function onFailure(words: string): unknown {
		return ComposerMessage.Failed({ id, words });
	}
	function onSuccess(value: unknown): unknown {
		return ComposerMessage.Sent({ id, value: messageOf(onDone, value) });
	}
	if (command.asked !== undefined) {
		return command.asked({ asks: true, by: command, onDone: () => undefined, onFailure, onSuccess });
	}
	return Command.isUnmatched(command)
		? command.pipe(Command.match({ onFailure: (error: unknown) => onFailure(wordsOf(error)), onSuccess }))
		: command;
}
