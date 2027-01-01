import type * as Atom from "effect/reactivity/Atom";
import type { Component, Route, View } from "effect/ui";
import type { TagOf } from "#TagOf.ts";
import type { AtomOf } from "#ui/atomsOf.ts";
import type { ChecksOf, ForHolder, ForSignedIn, Granted, PermissionsOf, SignInFor } from "#ui/needs.ts";
import type { Wording } from "#ui/rejections.ts";
import type { SignOut } from "#ui/SignOut.ts";
import type { StuckState } from "#ui/StuckState.ts";

export type ForVisitors = "anybody" | "signedOut";

type PermissionsIn<TQueries, C> = PermissionsOf<TQueries> | PermissionsBehind<C>;
type PermissionsBehind<C> = [0] extends [1 & View.Requirements<C>]
	? never
	: View.Requirements<C> extends infer R
		? R extends ForHolder<infer TPermission>
			? TPermission
			: never
		: never;
type ReadsPerson<C> = [0] extends [1 & View.Requirements<C>]
	? never
	: Extract<View.Requirements<C>, Component.Shared<"Session"> | ForSignedIn | SignOut>;
type NeedsSignIn<TQueries> = {
	[K in keyof TQueries]: [SignInFor<ChecksOf<TQueries[K]>>] extends [never] ? never : K;
}[keyof TQueries];

type Said<TPermission> = TPermission extends `${infer TName}:${infer TStrength}` ? (TStrength extends "any" ? `${TName}.any` : TName) : never;

// Each of these is what the error says at `who`, so its words name what to write there.
export type WhoFor<TWho, TQueries, C, TStarts = never> = [Exclude<PermissionsIn<TQueries, C>, Granted<TWho>>] extends [never]
	? TWho extends ForVisitors
		? [ReadsPerson<C>] extends [never]
			? [NeedsSignIn<TQueries>] extends [never]
				? [Extract<TStarts, ForSignedIn>] extends [never]
					? TWho
					: "signedIn: what `starts` sends is only for people who are signed in"
				: `signedIn: only people who are signed in may read ${NeedsSignIn<TQueries> & string}`
			: "signedIn: a part of the view is only for people who are signed in"
		: TWho
	: `the permission ${Said<Exclude<PermissionsIn<TQueries, C>, Granted<TWho>>>}, which its queries or a part of its view ask for`;

export type Finished<TPath extends string, TWho, TQueries, TFinished> = TFinished extends true
	? TWho extends ForVisitors
		? [Route.PathParams<TPath>] extends [never]
			? [keyof TQueries] extends [never]
				? true
				: "false: the build cannot ask, so read them in a part of the view"
			: `false: the build writes one address, and this one has :${Route.PathParams<TPath>}`
		: 'false: the build knows no person, so this needs who: "anybody" or "signedOut"'
	: TFinished;

type Failed<E, TTag> = Extract<E, { readonly _tag: TTag }>;
type FailureOf<E, TTag> = TTag extends "NotFound"
	? "write `missing` beside `view` instead: it says what stands there"
	: Wording<Failed<E, TTag>, undefined>;
export type RejectionsOf<E> = { readonly [TTag in TagOf<E>]?: FailureOf<E, TTag> };

type Keys =
	| "description"
	| "frame"
	| "linkPreview"
	| "missing"
	| "starts"
	| "params"
	| "prerendered"
	| "queries"
	| "rejections"
	| "search"
	| "state"
	| "title"
	| "view"
	| "who";
export type OnlyKnown<TKey extends string> = {
	readonly [K in TKey]: K extends Keys ? unknown : K extends "failures" ? "write `rejections`, which a page has in its place" : `a page has no ${K}`;
};

type Taken = "coming" | "goTo" | "params" | "refresh" | "refreshing" | "search" | "sending" | "session" | "set" | "title";

// What a page leaves out is said at its address: at the definition TypeScript would print all of it first.
// It waits for the view, because an error before that leaves the view's own arguments without types.
export type Unasked<TQueries> = {
	[K in keyof TQueries]: [0] extends [1 & TQueries[K]]
		? never
		: AtomOf<TQueries[K]> extends Atom.Atom<unknown> | null | readonly Atom.Atom<unknown>[]
			? never
			: K;
}[keyof TQueries] &
	string;

export type Complete<TPath, TKey, C, TQueries, TState, TQuery = Extract<keyof TQueries, keyof TState | Taken> | Extract<keyof TState, Taken>> = [
	Unasked<TQueries>,
] extends [never]
	? Asked<TPath, TKey, C, TState, TQuery>
	: Unread<TQueries>;
export type Unread<TQueries, TName extends Unasked<TQueries> = Unasked<TQueries>> = TName extends unknown
	? TQueries[TName] extends { readonly query: unknown }
		? `write .query(…) after ${TName}, or null when it is not asked`
		: [Extract<AtomOf<TQueries[TName]>, Atom.Atom<unknown>>] extends [never]
			? `${TName} is nothing that queries can follow. For the time write ${TName}: now`
			: `write ${TName}: … ? … : null, because only null is not asked`
	: never;
type Asked<TPath, TKey, C, TState, TQuery> =
	unknown extends View.Requirements<C>
		? TPath
		: [TQuery] extends [never]
			? [StuckState<TState> | Unsaid<TKey>] extends [never]
				? TPath
				: FirstOf<Unsaid<TKey>, StuckState<TState>>
			: `rename ${TQuery & string}: the view already gets a ${TQuery & string}`;

export type FirstOf<TFirst, TSecond> = [TFirst] extends [never] ? TSecond : TFirst;

type Unsaid<TKey> = "who" extends TKey ? TitleOrView<TKey> : "who is missing: say who may see the page";
type TitleOrView<TKey> = "title" extends TKey
	? "view" extends TKey
		? never
		: "view is missing: draw the page"
	: "title is missing: name the window";
