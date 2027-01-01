import { Cause, Effect, Layer, Option, Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { ContextType } from "react";
import type { FailureChoices } from "@shivaedev/client/failureChoices.ts";
import { type UnexpectedFailure, unexpectedFailure } from "@shivaedev/client/unexpectedFailure.ts";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { wordsOf } from "@shivaedev/kit/pressing/wordsOf.ts";
import type { FailureHost } from "#client/FailureHostContext.ts";
import { decide, defaultRetry } from "#client/failureDecision.ts";
import type { NoticeContext } from "#client/NoticeContext.ts";
import { publishNotice } from "#noticeStore.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

const runtime = Atom.runtime(Layer.empty);

// A lost connection keeps the screen loading until the socket returns, and a refused read is the query's `denied` state.
function shownByScreen(error: unknown): boolean {
	return Predicate.isTagged(error, "RpcClientError") || Predicate.isTagged(error, "QueryReadDenied");
}

type Words = { readonly descriptor: NoticeDescriptor } | { readonly unexpected: UnexpectedFailure };
export type RefreshNotice = Words & { readonly key: string; readonly retries: boolean };

function wordsFor(error: unknown, cause: Cause.Cause<unknown>, choices: FailureChoices): Words | undefined {
	const decision = decide<never>(error, undefined, choices);
	if (decision._tag === "notice") {
		return { descriptor: decision.descriptor };
	}
	if (decision._tag !== "unexpected") {
		return undefined;
	}
	const message = failureKind(error) === "app" ? wordsOf(error) : "";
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
	const again = told.retries ? Effect.sync(retry) : undefined;
	if ("unexpected" in told) {
		return host?.report(told.unexpected, again);
	}
	const action = told.descriptor.action ?? (again && { label: "Try again", run: again });
	return publishNotice(store, runtime, action === undefined ? told.descriptor : { ...told.descriptor, action }, "rejection");
}
