import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { Component, Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { Queries } from "#ui/answers.ts";
import type { Audience, LeadsTo } from "#ui/decide.ts";
import type { QueryView } from "#ui/queryView.ts";
import type { SendCommand } from "#ui/SendCommand.ts";
import type { SignOut } from "#ui/SignOut.ts";

export type PersonOnly = Component.Shared<"Session"> | ContractsClient | Reactivity | SendCommand | SignOut;

export interface Page<in TRoute, out R = never> {
	readonly audience: Audience;
	readonly frame?: Frame<View.Content<never, AtomRegistry.AtomRegistry | Router.Router>> | undefined;
	readonly marketing?: boolean | undefined;
	readonly needs?: () => R;
	readonly queries?: ((route: TRoute) => Queries) | undefined;
	readonly view: (h: Html.H<never>, route: TRoute) => View.Content<never, AtomRegistry.AtomRegistry>;
	readonly visitors?: Omit<Page<TRoute>, "needs"> | undefined;
}

type Frame<C> = (h: Html.H<never>, page: View.Content<never, AtomRegistry.AtomRegistry | Router.Router>) => C;
type AnyContent = View.Content<never, unknown>;
type Draws<TRoute, C> = (h: Html.H<never>, route: TRoute) => C;
type Needs<C> = Exclude<View.Requirements<C>, PersonOnly>;

type PropsFrom<TRoute, TProps> = unknown extends TProps ? [] : [props: (route: TRoute) => TProps];
type ErasedView<TRoute> = Draws<TRoute, View.Content<never, AtomRegistry.AtomRegistry>> | ErasedQueryView;

interface ErasedQueryView {
	readonly queries: (props: unknown) => Queries;
	(h: Html.H<never>, placed: { readonly props: unknown }): View.Content<never, AtomRegistry.AtomRegistry>;
}

function page<TRoute>(audience: Audience, view: ErasedView<TRoute>, propsOf: (route: TRoute) => unknown = () => undefined): Page<TRoute> {
	if (!("queries" in view)) {
		return { audience, view };
	}
	return { audience, queries: (route) => view.queries(propsOf(route)), view: (h, route) => view(h, { props: propsOf(route) }) };
}

export function signedIn<TRoute, TProps, R>(view: QueryView<TProps, R>, ...props: PropsFrom<TRoute, TProps>): Page<TRoute, Exclude<R, PersonOnly>>;
export function signedIn<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Needs<C>>;
export function signedIn<TRoute>(view: ErasedView<TRoute>, propsOf?: (route: TRoute) => unknown): Page<TRoute> {
	return page("signedIn", view, propsOf);
}

export function allowed<TRoute, TProps, R>(
	permission: Permission,
	view: QueryView<TProps, R>,
	...props: PropsFrom<TRoute, TProps>
): Page<TRoute, Exclude<R, PersonOnly>>;
export function allowed<TRoute, C extends AnyContent>(permission: Permission, view: Draws<TRoute, C>): Page<TRoute, Needs<C>>;
export function allowed<TRoute>(permission: Permission, view: ErasedView<TRoute>, propsOf?: (route: TRoute) => unknown): Page<TRoute> {
	return page({ permission }, view, propsOf);
}

export function invited<TRoute, TProps, R>(view: QueryView<TProps, R>, ...props: PropsFrom<TRoute, TProps>): Page<TRoute, Exclude<R, PersonOnly>>;
export function invited<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Needs<C>>;
export function invited<TRoute>(view: ErasedView<TRoute>, propsOf?: (route: TRoute) => unknown): Page<TRoute> {
	return page("invited", view, propsOf);
}

export function signedOut<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Exclude<View.Requirements<C>, SendCommand>>;
export function signedOut<TRoute>(view: ErasedView<TRoute>): Page<TRoute> {
	return page("signedOut", view);
}

export function anybody<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Exclude<View.Requirements<C>, SendCommand>>;
export function anybody<TRoute>(view: ErasedView<TRoute>): Page<TRoute> {
	return page("anybody", view);
}

// For anybody, and written as finished HTML by the build, so a search engine and a phone on a slow line read it before the app is there.
export function marketing<TRoute, C extends AnyContent>(view: Draws<TRoute, C>): Page<TRoute, Exclude<View.Requirements<C>, SendCommand>>;
export function marketing<TRoute>(view: ErasedView<TRoute>): Page<TRoute> {
	return { ...page("anybody", view), marketing: true };
}

export function leadsTo<TRoute>(where: LeadsTo): Page<TRoute> {
	return { audience: where, view: (h) => h.div };
}

// One address with a page of its own for visitors, such as "/". They also see it until the app knows who is there.
export function visitorsSee<TRoute, R, TVisitors>(own: Page<TRoute, R>, visitors: Page<TRoute, TVisitors>): Page<TRoute, R | TVisitors>;
export function visitorsSee<TRoute>(own: Page<TRoute, unknown>, visitors: Page<TRoute, unknown>): Page<TRoute, unknown> {
	return { ...own, visitors };
}

export function framed<TRoute, R, C extends AnyContent>(inside: Page<TRoute, R>, frame: Frame<C>): Page<TRoute, Needs<C> | R>;
export function framed<TRoute>(
	inside: Page<TRoute, unknown>,
	frame: Frame<View.Content<never, AtomRegistry.AtomRegistry | Router.Router>>,
): Page<TRoute, unknown> {
	return { ...inside, frame };
}

export type PageServices<TPages> = { [K in keyof TPages]-?: TPages[K] extends Page<never, infer R> ? R : never }[keyof TPages];
