import type { Layer } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Auth } from "#Auth.ts";
import type { AppPart } from "#ui/AppPart.ts";
import type { AppClient } from "#ui/connect.ts";
import type { FailureView } from "#ui/failureView.ts";
import type { GoBack } from "#ui/GoBack.ts";
import type { GoTo } from "#ui/GoTo.ts";
import type { LoadingView } from "#ui/look.ts";
import type { NoticeOptions } from "#ui/NoticeOptions.ts";
import type { NeedsAuth, NeedsContract, PageAt } from "#ui/needs.ts";
import type { Opening } from "#ui/openingWords.ts";
import type { Drawn, Page, PageServices, PersonOnly } from "#ui/pages.ts";
import type { PageRegistry, VisitorAuth } from "#ui/visitor.ts";

type RouteOf<TUnion, K> = TUnion extends { readonly Type: infer TRoute } ? Extract<TRoute, { readonly _tag: K }> : never;
type TagOf<TUnion> = TUnion extends { readonly Type: { readonly _tag: infer TTag extends string } } ? TTag : never;

export type PagesOf<TUnion> = { readonly [K in TagOf<TUnion>]: Page<RouteOf<TUnion, K>, unknown> };

export interface SessionAppOptions<TPages, TShell extends View.Content<never, unknown>> {
	readonly auth: VisitorAuth;
	readonly client: AppClient;
	readonly device?: Layer.Layer<never>;
	readonly failure?: FailureView;
	// What stands there while a query is on its way and nothing else can.
	readonly loading?: LoadingView;
	readonly notices?: NoticeOptions;
	readonly onConnect?: (registry: AtomRegistry.AtomRegistry) => void;
	// What stands there until the app knows who is there. It failed while the host is out of reach, and keeps trying by itself.
	readonly opening?: <Msg>(h: Html.H<Msg>, opening: Opening<Msg>) => View.Content<Msg>;
	readonly pages: TPages;
	readonly parts?: readonly AppPart[];
	readonly shell?: (h: Html.H<never>, page: Drawn) => TShell;
}

type PathsOf<TUnion> = TUnion extends { readonly routes: infer TRoutes } ? Extract<TRoutes[keyof TRoutes], { readonly path: string }>["path"] : never;
export type WithMissing<TUnion> = "/*" extends PathsOf<TUnion> ? unknown : 'The app has no page for "/*", which says that an address leads nowhere';
type NameOf<TContract> = TContract extends { readonly declaration: { readonly name: infer TName extends string } } ? TName : never;

export type Given<TUnion, TAuth, TContracts> =
	(TAuth extends Auth ? NeedsAuth : never) | NeedsContract<NameOf<TContracts[keyof TContracts]>> | PageAt<PathsOf<TUnion>>;

export type SessionAppNeeds<TPages, TShell> = Exclude<
	PageServices<TPages> | Exclude<View.Requirements<TShell>, PersonOnly>,
	AtomRegistry.AtomRegistry | GoBack | GoTo | PageRegistry
>;
