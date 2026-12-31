import type { Command } from "effect/ui";
import type { Question } from "#pressing/Pressing.ts";

export interface AskedQuestion extends Question {
	readonly words: string;
}

interface Does<R> {
	readonly asks: AskedQuestion | undefined;
	readonly runs: Command.Command<unknown, R> | undefined;
	readonly sends: unknown;
	// What a box or a choice is to become.
	readonly wants: unknown;
}

export class Press<out R = unknown> {
	readonly does: Does<R>;

	constructor(does: Does<R>) {
		this.does = does;
	}
}
