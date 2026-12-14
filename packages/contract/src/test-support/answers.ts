import { Cause, type Effect, Exit, Predicate } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { Key } from "@shivaedev/changes/keys.ts";
import { captureOutcome, renderOutcome } from "@shivaedev/test-story/server/captureOutcome.ts";
import type { LiveHint } from "#live.ts";
import type { QueryUpdate } from "#queryUpdate.ts";
import type { QueryReadDenied } from "#readPolicyErrors.ts";

function field(error: object, name: string): string {
	return Predicate.hasProperty(error, name) ? String(error[name]) : "";
}

function tagged(error: unknown, words: string): string {
	return error instanceof Error ? words : `${words}, left as an undecoded object`;
}

export function refusal(error: unknown): string {
	if (!Predicate.hasProperty(error, "_tag")) {
		return `untagged failure ${String(error)}`;
	}
	switch (error._tag) {
		case "NotFound":
			return tagged(error, "not found");
		case "InternalServerError":
			return tagged(error, `internal server error: ${field(error, "message")}`);
		case "Conflict":
			return tagged(error, `conflict: ${field(error, "message")}`);
		case "NoteMissing":
			return tagged(error, `note ${field(error, "id")} is missing`);
		case "Invalid":
			return tagged(error, `invalid ${field(error, "field")}: ${field(error, "message")}`);
		case "TitleTaken":
			return tagged(error, `${field(error, "field")} taken: ${field(error, "message")}`);
		case "Denied":
			return tagged(error, "denied");
		case "ServiceUnavailable":
			return tagged(error, `service unavailable: ${field(error, "message")}`);
		case "ReadFailed":
			return tagged(error, "read failed");
		case "Unauthorized":
			return tagged(error, "no session");
		case "Unavailable":
			return tagged(error, "unavailable");
		case "QueryReadDenied":
			return tagged(error, "read denied");
		case "WebSocketRequired":
			return tagged(error, field(error, "message"));
		case "MissingReadPolicy":
			return tagged(error, `missing read policy: ${field(error, "message")}`);
		case "Rejected":
			return tagged(error, "rejected");
		default:
			return `untranslated ${String(error._tag)}`;
	}
}

function renderers<A>(success: (value: A) => string) {
	return {
		onDefect: (_defect: unknown, cause: Cause.Cause<unknown>) => `died: ${Cause.pretty(cause)}`,
		onFailure: (error: unknown) => `failed with ${refusal(error)}`,
		onInterrupt: () => "interrupted",
		onSuccess: success,
	};
}

export function failure(cause: Cause.Cause<unknown>): string {
	return renderOutcome(
		Exit.failCause(cause),
		renderers(() => "completed"),
	);
}

export function ending<A>(exit: Exit.Exit<A, unknown>, success: (value: A) => string = () => "completed"): string {
	return renderOutcome(exit, renderers(success));
}

export function answered<A, E, R>(effect: Effect.Effect<A, E, R>, success: (value: A) => string): Effect.Effect<string, never, R> {
	return captureOutcome(effect, renderers(success));
}

export function streams(count: number, state: "open" | "opened"): string {
	switch (count) {
		case 0:
			return `no streams ${state}`;
		case 1:
			return `one stream ${state}`;
		default:
			return `${count} streams ${state}`;
	}
}

export function shown<A, TWords>(result: AsyncResult.AsyncResult<A, unknown>, words: (value: A) => TWords): TWords | string {
	if (AsyncResult.isSuccess(result)) {
		return words(result.value);
	}
	return AsyncResult.isFailure(result) ? failure(result.cause) : "still loading";
}

export function thrown(act: () => unknown): string {
	try {
		act();
		return "nothing thrown";
	} catch (error) {
		return error instanceof Error ? error.message : String(error);
	}
}

export function times(count: number): string {
	switch (count) {
		case 0:
			return "never";
		case 1:
			return "once";
		case 2:
			return "twice";
		default:
			return `${count} times`;
	}
}

function keyWords(key: Key): string {
	switch (key._tag) {
		case "Item":
			return `${key.collection} ${key.id}`;
		case "List":
			return `the ${key.collection} list`;
		case "Bucket":
			return `${key.collection} with ${key.field} ${key.value}`;
	}
}

export function hintWords(hint: LiveHint | QueryReadDenied): string {
	if (hint._tag === "QueryReadDenied") {
		return "read denied";
	}
	return hint._tag === "Resync" ? "resync" : `changed ${hint.keys.map(keyWords).join(", ")}`;
}

export function updateWords(update: QueryUpdate): string {
	switch (update._tag) {
		case "Result":
			return String(update.value);
		case "Unchanged":
			return "unchanged";
		case "Syncing":
			return "syncing";
		case "Synced":
			return `synced ${update.ids.join(", ")}`;
		default:
			return hintWords(update);
	}
}
