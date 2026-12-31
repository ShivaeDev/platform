import { Effect } from "effect";
import { Command, Component } from "effect/ui";
import { SendCommand } from "#ui/SendCommand.ts";
import type { Notice } from "#ui/Sending.ts";
import { keepWay } from "#ui/sendWays.ts";

// What makes it another notice than the last one about the same.
function wordsOf({ action, message }: Notice) {
	return { href: action && "href" in action ? action.href : null, label: action?.label ?? null, message };
}

// Tells something that no command of this person caused, such as what somebody else did. `about` is what it is about: the next notice about
// the same takes its place, and `null` takes it back.
export function tell(about: string, notice: Notice | null): Command.Command<Component.Noop, SendCommand> {
	const way = keepWay(() => ({ chooses: () => undefined, news: notice, retries: false, run: () => Effect.void, says: undefined }));
	return Command.match(SendCommand.make({ command: `news: ${about}`, input: notice && wordsOf(notice), way }), {
		onFailure: () => Component.noop,
		onSuccess: () => Component.noop,
	});
}
