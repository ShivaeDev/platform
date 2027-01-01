import { Command, Component } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import type { Asks } from "#ui/Asks.ts";
import type { GoTo } from "#ui/GoTo.ts";

function noop() {
	return Component.noop;
}

// A command of an app often ends with nothing, and a part would take that for an event of its own.
function said(result: unknown) {
	return result ?? Component.noop;
}

// What `starts` or `set` were given, as a command that the view can run. What `send` made has not said yet who hears of its answer.
export function startedCommand(command: unknown): Command.Command<Asks | Component.Noop, GoTo> {
	return trusted(
		Command.isUnmatched(command)
			? Command.match({ onFailure: noop, onSuccess: noop })(command)
			: Command.map(trusted<Command.Command<unknown>>(command), said),
	);
}
