import type { Effect } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { Component, Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { ContractsClient } from "@shivaedev/contract/makeClient.ts";
import type { Queries } from "#ui/answers.ts";
import type { Audience, LeadsTo } from "#ui/decide.ts";
import type { GoTo } from "#ui/GoTo.ts";
import type { Place } from "#ui/Here.ts";
import type { LinkPreview } from "#ui/linkPreview.ts";
import type { ForHolder, ForSignedIn } from "#ui/needs.ts";
import type { SendCommand } from "#ui/SendCommand.ts";
import type { SignOut } from "#ui/SignOut.ts";

export type PersonOnly =
	Component.Shared<"Here"> | Component.Shared<"Session"> | ContractsClient | ForHolder<string> | ForSignedIn | Reactivity | SendCommand | SignOut;

export interface Missing {
	readonly message: string;
	readonly title: string;
}

export interface Standing extends Pick<Place, "href" | "session"> {
	// Something around the page already draws its `main` and its heading.
	readonly framed: boolean;
}

export interface Page<in TRoute, out R = never> {
	readonly around?: PageFrame<TRoute> | undefined;
	readonly audience: Audience;
	readonly code?: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>> | undefined;
	readonly frame?: PageFrame<TRoute> | undefined;
	readonly linkPreview?: LinkPreview | undefined;
	readonly load?: Effect.Effect<Page<TRoute>, unknown>;
	readonly loaded?: () => Page<TRoute> | undefined;
	readonly missing?: Missing | ((route: TRoute) => Missing) | undefined;
	readonly needs?: () => R;
	readonly path?: string | undefined;
	readonly prerendered?: boolean | undefined;
	readonly queries?: ((route: TRoute) => Queries) | undefined;
	// Its name, where two pages share an address and the route has the name of either.
	readonly tag?: string | undefined;
	readonly title?: string | undefined;
	readonly titled?: ((values: Readonly<Record<string, unknown>>, route: TRoute) => string) | undefined;
	readonly view?: (h: Html.H<never>, route: TRoute, standing: Standing) => View.Content<never, AtomRegistry.AtomRegistry | GoTo>;
	readonly visitors?: Omit<Page<TRoute>, "needs"> | undefined;
}

export type Around = AtomRegistry.AtomRegistry | Component.Shared<"Here"> | GoTo | Router.Router;
export type Drawn = View.Content<never, Around>;
export type PageFrame<in TRoute> = (h: Html.H<never>, page: Drawn, at: TRoute, title: string) => Drawn;

export function leadsTo<TRoute>(where: LeadsTo): Page<TRoute> {
	return { audience: where, view: (h) => h.div };
}

export type PageServices<TPages> = { [K in keyof TPages]-?: TPages[K] extends Page<never, infer R> ? R : never }[keyof TPages];
