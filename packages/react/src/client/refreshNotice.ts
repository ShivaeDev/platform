import { Cause, Effect, Layer, Option, Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { ContextType } from "react";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import type { FailureHost } from "#client/FailureHostContext.ts";
import { decide, defaultRetry } from "#client/failureDecision.ts";
import type { FailureChoices } from "#client/failures.ts";
import type { NoticeContext } from "#client/NoticeContext.ts";
import type { NoticeDescriptor } from "#client/notices.ts";
import { type UnexpectedFailure, unexpectedFailure } from "#client/unexpectedFailure.ts";
import { publishNotice } from "#noticeStore.ts";

const runtime = Atom.runtime(Layer.empty);

function noField(): undefined {
	return undefined;
}

// A lost connection keeps the screen loading until the socket returns, and a refused read is the query's `denied` state.
function shownByScreen(error: unknown): boolean {
	return Predicate.isTagged(error, "RpcClientError") || Predicate.isTagged(error, "QueryReadDenied");
}

type Words = { readonly descriptor: NoticeDescriptor } | { readonly unexpected: UnexpectedFailure };
export type RefreshNotice = Words & { readonly key: string; readonly retries: boolean };

function ownMessage(error: unknown): string {
	const own = failureKind(error) === "app" && Predicate.hasProperty(error, "message") ? error.message : "";
	return Predicate.isString(own) ? own : "";
}

function wordsFor(error: unknown, cause: Cause.Cause<unknown>, choices: FailureChoices): Words | undefined {
	const decision = decide<never>(error, undefined, choices, noField);
	if (decision._tag === "notice") {
		return { descriptor: decision.descriptor };
	}
	if (decision._tag !== "unexpected") {
		return undefined;
	}
	const message = ownMessage(error);
	return message === "" ? { unexpected: unexpectedFailure(cause) } : { descriptor: { message } };
}

function keyOf(words: Words, error: unknown): string {
	const { message } = "unexpected" in words ? words.unexpected : words.descriptor;
	const tag = Predicate.hasProperty(error, "_tag") ? String(error._tag) : "";
	return `${tag}: ${Predicate.isString(message) ? message : ""}`;
}

export function refreshNotice(cause: Cause.Cause<unknown>, choices: FailureChoices): RefreshNotice | undefined {
	const found = Cause.findErrorOption(cause);
	if (Option.isNone(found)) {
		const words = { unexpected: unexpectedFailure(cause) };
		return Cause.hasDies(cause) ? { ...words, key: keyOf(words, undefined), retries: true } : undefined;
	}
	const error = found.value;
	const words = shownByScreen(error) ? undefined : wordsFor(error, cause, choices);
	return words && { ...words, key: keyOf(words, error), retries: defaultRetry(error, true) === true };
}

export interface Hosts {
	readonly host: FailureHost | undefined;
	readonly store: ContextType<typeof NoticeContext>;
}

export function publishRefresh(told: RefreshNotice, retry: () => void, { host, store }: Hosts): (() => void) | undefined {
	if ("unexpected" in told) {
		return host?.report(told.unexpected, told.retries ? retry : undefined);
	}
	const action = told.descriptor.action ?? (told.retries ? { label: "Retry", run: Effect.sync(retry) } : undefined);
	return publishNotice(store, runtime, action === undefined ? told.descriptor : { ...told.descriptor, action }, "rejection");
}
