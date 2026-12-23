import { RegistryContext } from "@effect/atom-react";
import { Effect, Layer } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { createElement, Fragment, type ReactNode, useContext, useInsertionEffect, useLayoutEffect, useMemo, useRef } from "react";
import { newerPageNow, takeNewerPage } from "@shivaedev/contract/newerPage.ts";
import { closeInactiveNotice } from "#client/adapters/closeInactiveNotice.ts";
import { refuseNestedNoticeHost } from "#client/adapters/refuseNestedNoticeHost.ts";
import { type FailureHost, FailureHostContext } from "#client/FailureHostContext.ts";
import { landingNotice } from "#client/landingNotice.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { NoticeCorner } from "#client/NoticeCorner.ts";
import { newerPageWords } from "#client/newerPageWords.ts";
import { noticeNewerPage } from "#client/noticeNewerPage.ts";
import type { UnexpectedFailure } from "#client/unexpectedFailure.ts";
import type { NoticeClock, NoticeKind } from "#noticeEntry.ts";
import { noticeStore, publishNotice } from "#noticeStore.ts";
import type { NoticeDescriptor as SharedNoticeDescriptor, NoticeFeedback as SharedNoticeFeedback } from "#noticeTypes.ts";

export interface NoticeDescriptor<R = never> extends SharedNoticeDescriptor<R, ReactNode> {}
export interface Notice {
	readonly action?:
		| {
				readonly label: ReactNode;
				readonly pending: boolean;
				readonly result: AsyncResult.AsyncResult<unknown, unknown>;
				readonly run: () => void;
		  }
		| undefined;
	readonly dismiss: () => void;
	readonly id: number;
	readonly kind: NoticeKind;
	readonly message: ReactNode;
}
export interface NoticeFeedback<TInput, A, R = never> extends SharedNoticeFeedback<TInput, A, R, ReactNode> {}
export type FailureNotice = Omit<NoticeDescriptor, "action">;
const defaultClock = Atom.runtime(Layer.empty);
const retryRuntime = Atom.runtime(Layer.empty);
export function renderNotice(notice: Notice): ReactNode {
	const action = notice.action;
	return createElement(
		"div",
		{ "data-notice": notice.kind, role: notice.kind === "success" ? "status" : "alert" },
		createElement("p", null, notice.message),
		action && createElement("button", { disabled: action.pending, onClick: action.run, type: "button" }, action.label),
		createElement("button", { onClick: notice.dismiss, type: "button" }, "Dismiss"),
	);
}
function failureNotice(failure: UnexpectedFailure): FailureNotice {
	return { message: failure.message };
}

// A screen that must show a failure in place, such as a route that could not load, still shows one when the app silences the notice.
function wordingOf(failure: UnexpectedFailure, wording: (failure: UnexpectedFailure) => FailureNotice | "silent"): ReactNode {
	const descriptor = wording(failure);
	return descriptor === "silent" ? failure.message : descriptor.message;
}

export const defaultFailureHost: FailureHost = {
	report: () => undefined,
	word: (failure) => wordingOf(failure, failureNotice),
};
export function NoticeHost({
	children,
	className,
	failure = failureNotice,
	render = renderNotice,
	runtime = defaultClock,
}: {
	readonly children: ReactNode;
	readonly className?: string | undefined;
	// The one place an application words the failures no screen handles: transport, server outages and defects.
	readonly failure?: ((failure: UnexpectedFailure) => FailureNotice | "silent") | undefined;
	readonly render?: ((notice: Notice) => ReactNode) | undefined;
	readonly runtime?: NoticeClock | undefined;
}): ReactNode {
	const registry = useContext(RegistryContext);
	refuseNestedNoticeHost(useContext(NoticeContext), registry);
	const store = useMemo(() => noticeStore<ReactNode>(registry, runtime), [registry, runtime]);
	const wordingRef = useRef(failure);
	useInsertionEffect(() => {
		wordingRef.current = failure;
	}, [failure]);
	const host = useMemo<FailureHost>(
		() => ({
			report: (unexpected, retry) => {
				const descriptor = wordingRef.current(unexpected);
				if (descriptor === "silent") {
					return undefined;
				}
				if (unexpected.kind === "outdated") {
					return store.publish(descriptor, "failure", { atom: takeNewerPage, label: newerPageWords[newerPageNow()?.by ?? "reload"].action });
				}
				const action = retry === undefined ? undefined : { label: "Retry", run: Effect.sync(retry) };
				return publishNotice(store, retryRuntime, { ...descriptor, action }, "failure");
			},
			word: (unexpected) => wordingOf(unexpected, wordingRef.current),
		}),
		[store],
	);
	useLayoutEffect(() => {
		store.open();
		const landing = registry.get(landingNotice);
		if (landing !== undefined) {
			registry.set(landingNotice, undefined);
			store.publish(landing, "success");
		}
		const stop = noticeNewerPage(store, registry);
		return () => {
			stop();
			closeInactiveNotice(store);
		};
	}, [registry, store]);
	return createElement(
		NoticeContext.Provider,
		{ value: store },
		createElement(
			FailureHostContext.Provider,
			{ value: host },
			createElement(Fragment, null, children, createElement(NoticeCorner, { className, render, store })),
		),
	);
}
