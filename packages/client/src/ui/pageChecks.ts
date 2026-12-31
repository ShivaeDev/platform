import type { Component, Route, View } from "effect/ui";
import type { Unhandled } from "#failureChoices.ts";
import type { Query } from "#ui/answers.ts";
import type { ChecksOf, ForHolder, ForSignedIn, Granted, PermissionsOf, SignInFor } from "#ui/needs.ts";
import type { SignOut } from "#ui/SignOut.ts";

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
export type WhoFor<TWho, TQueries, C> = [Exclude<PermissionsIn<TQueries, C>, Granted<TWho>>] extends [never]
	? TWho extends ForVisitors
		? [ReadsPerson<C>] extends [never]
			? [NeedsSignIn<TQueries>] extends [never]
				? TWho
				: `signedIn: only people who are signed in may read ${NeedsSignIn<TQueries> & string}`
			: "signedIn: a part of the view is only for people who are signed in"
		: TWho
	: `the permission ${Said<Exclude<PermissionsIn<TQueries, C>, Granted<TWho>>>}, which its queries or a part of its view ask for`;

export type Finished<TPath extends string, TWho, TQueries, TFinished> = TFinished extends true
	? TWho extends ForVisitors
		? [Route.PathParams<TPath>] extends [never]
			? [keyof TQueries] extends [never]
				? true
				: "false: the build has no server to read from"
			: `false: the build writes one address, and this one has :${Route.PathParams<TPath>}`
		: 'false: the build knows no person, so this needs who: "anybody" or "signedOut"'
	: TFinished;

type Failed<E, TTag> = Extract<E, { readonly _tag: TTag }>;
type Told<E, TTag> = "message" | ((error: Failed<E, TTag>) => { readonly message: string });
type TagOf<E> = E extends { readonly _tag: infer TTag extends string } ? TTag : never;
type FailureOf<E, TTag> = TTag extends "NotFound" ? "write `missing` beside `view` instead: it says what stands there" : Told<E, TTag>;
export type RejectionsOf<E> = { readonly [TTag in Unhandled<E>]: FailureOf<E, TTag> } & {
	readonly [TTag in Exclude<TagOf<E>, Unhandled<E>>]?: FailureOf<E, TTag>;
};

type Keys = "description" | "frame" | "missing" | "params" | "prerendered" | "queries" | "rejections" | "search" | "title" | "view" | "who";
export type OnlyKnown<TKey extends string> = {
	readonly [K in TKey]: K extends Keys ? unknown : K extends "failures" ? "write `rejections`, which a page has in its place" : `a page has no ${K}`;
};

type Taken = "goTo" | "params" | "refresh" | "refreshing" | "search" | "session" | "title";

// What a page leaves out is said at its address: at the definition TypeScript would print all of it first.
// It waits for the view, because an error before that leaves the view's own arguments without types.
type Unasked<TQueries> = {
	[K in keyof TQueries]: [0] extends [1 & TQueries[K]] ? never : TQueries[K] extends Query | null ? never : K;
}[keyof TQueries] &
	string;

export type Complete<TPath, TKey, E, C, TQueries, TQuery = keyof TQueries> = [Unasked<TQueries>] extends [never]
	? Asked<TPath, TKey, E, C, TQuery>
	: `${Unasked<TQueries>} is no query: write .query(…) after it, or null for one that is not asked`;
type Asked<TPath, TKey, E, C, TQuery> =
	unknown extends View.Requirements<C>
		? TPath
		: [Extract<TQuery, Taken>] extends [never]
			? [Unrefused<TKey, E> | Unsaid<TKey>] extends [never]
				? TPath
				: FirstOf<Unsaid<TKey>, Unrefused<TKey, E>>
			: `rename the query ${Extract<TQuery, Taken>}: the page has a ${Extract<TQuery, Taken>} of its own`;

type FirstOf<TFirst, TSecond> = [TFirst] extends [never] ? TSecond : TFirst;

type Unsaid<TKey> = "who" extends TKey ? TitleOrView<TKey> : "who is missing: say who may see the page";
type TitleOrView<TKey> = "title" extends TKey
	? "view" extends TKey
		? never
		: "view is missing: draw the page"
	: "title is missing: name the window";

type Unrefused<TKey, E> = [0] extends [1 & Unhandled<E>]
	? never
	: [Unhandled<E>] extends [never]
		? never
		: "rejections" extends TKey
			? never
			: `rejections is missing: say what ${Unhandled<E>} shows`;
