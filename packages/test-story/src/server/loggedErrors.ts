import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import type * as LogLevel from "effect/LogLevel";
import { projectFrames } from "#server/adapters/projectFrames.ts";
import { describeValue } from "#server/render.ts";

interface LoggedError {
	readonly cause: Cause.Cause<unknown>;
	readonly level: LogLevel.LogLevel;
	readonly message: unknown;
}

const SHOWN = 3;

// One list for the process, because a host in a kit's layer starts before the stories that it serves.
const errors: LoggedError[] = [];

export const forgetLoggedErrors = Effect.sync(() => {
	errors.length = 0;
});

export function noteLoggedError(log: LoggedError): void {
	if (log.level === "Error" || log.level === "Fatal") {
		errors.push(log);
	}
}

function shown({ cause, message }: LoggedError): string {
	const told = Array.isArray(message) ? message.map(describeValue).join(" ") : describeValue(message);
	return [told, projectFrames(Cause.pretty(cause))].filter((part) => part !== "").join(": ");
}

// A caller is told only that something went wrong, so the reason stands in the log.
export function loggedErrors(): string[] {
	if (errors.length === 0) {
		return [];
	}
	const more = errors.length - SHOWN;
	return ["Errors logged during the story:", ...errors.slice(0, SHOWN).map(shown), ...(more > 0 ? [`and ${more} more`] : []), ""];
}
