import type { Reactivity } from "effect/reactivity/Reactivity";
import type { Component, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { Audience } from "#ui/decide.ts";
import type { Send } from "#ui/Send.ts";
import type { SignOut } from "#ui/SignOut.ts";

export type PersonOnly = Component.Shared<"Session"> | ContractsClient | Reactivity | Send | SignOut;

export interface Page<in TRoute, out R = never> {
	readonly audience: Audience;
	readonly needs?: () => R;
	readonly view: (h: Html.H<never>, route: TRoute) => View.Content<never>;
}

type AnyContent = View.Content<never, unknown>;
type Draws<TRoute, C> = (h: Html.H<never>, route: TRoute) => C;
type Needs<C> = Exclude<View.Requirements<C>, PersonOnly>;

function page<TRoute, C extends AnyContent, R>(audience: Audience, view: Draws<TRoute, C>): Page<TRoute, R>;
function page<TRoute>(audience: Audience, view: Page<TRoute>["view"]): Page<TRoute> {
	return { audience, view };
}

export function signedIn<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Needs<C>> {
	return page("signedIn", view);
}

// For somebody who is signed in without the permission there is no such page.
export function allowed<TRoute, C extends AnyContent>(permission: Permission, view: Draws<TRoute, C>): Page<TRoute, Needs<C>> {
	return page({ permission }, view);
}

// Like `signedIn`, but a visitor is asked to sign up where the app has a page for that.
export function invited<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Needs<C>> {
	return page("invited", view);
}

export function signedOut<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, View.Requirements<C>> {
	return page("signedOut", view);
}

export function anybody<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, View.Requirements<C>> {
	return page("anybody", view);
}

export type PageServices<TPages> = { [K in keyof TPages]: TPages[K] extends Page<never, infer R> ? R : never }[keyof TPages];
