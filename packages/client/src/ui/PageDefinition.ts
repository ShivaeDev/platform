import type { Schema } from "effect";
import type { Route, View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { Doing, Reading, StartedNeeds } from "#ui/AnswersShown.ts";
import type { SetOrGoTo } from "#ui/Asks.ts";
import type { LinkPreview } from "#ui/linkPreview.ts";
import type { Finished, ForVisitors, RejectionsOf, WhoFor } from "#ui/pageChecks.ts";
import type { Around, Drawn, Missing } from "#ui/pages.ts";
import type { SendCommand } from "#ui/SendCommand.ts";
import type { State } from "#ui/steps.ts";
import type { ErrorIn, ValuesOf } from "#ui/valuesOf.ts";

export type Fields = Schema.Struct.Fields;
export type None = Record<never, never>;
type TypeOf<TField> = TField extends { readonly Type: infer T } ? T : never;

export interface At<TPath extends string, P, S extends Fields> {
	readonly params: {
		readonly [K in Route.PathParams<TPath> | (TPath extends `${string}/*` ? "*" : never)]: K extends keyof P ? TypeOf<P[K]> : string;
	};
	readonly search: Schema.Struct.Type<S>;
}

type Words<TQueries, TAt> = string | ((shown: TAt & ValuesOf<TQueries>) => string);

export type WithSession<TWho> = TWho extends ForVisitors ? unknown : { readonly session: RememberedSession };

type ParamsFor<TPath extends string, P> = {
	readonly [K in keyof P]: K extends Route.PathParams<TPath> ? P[K] : `the address has no :${K & string}`;
};

export interface Titled {
	readonly title: string;
}

export type AlwaysThere = Around | SendCommand;

export type OwnFrame = (h: Html.H<never>, page: Drawn, at: Titled) => View.Content<never, AlwaysThere>;

// TypeScript reads the fields in their order, and it knows what `rejections` and `starts` get only after `queries`: hence their names.
export interface PageDefinition<
	TPath extends string,
	TWho,
	P,
	S extends Fields,
	TQueries,
	C,
	F,
	TFinished,
	TState extends State = None,
	TStarts = undefined,
> {
	readonly description?: Words<TQueries, NoInfer<At<TPath, P, S>>>;
	readonly frame?: (h: Html.H<never>, page: Drawn, at: NoInfer<At<TPath, P, S>> & Titled) => F;
	readonly linkPreview?: LinkPreview;
	readonly missing?: Missing | ((at: NoInfer<At<TPath, P, S>>) => Missing);
	readonly params?: ParamsFor<TPath, P>;
	readonly prerendered?: Finished<TPath, TWho, TQueries, TFinished>;
	readonly queries?: (at: NoInfer<At<TPath, P, S>> & TState) => TQueries;
	readonly rejections?: RejectionsOf<ErrorIn<TQueries[keyof TQueries]>>;
	readonly search?: S;
	readonly starts?: (
		now: Doing<TState> & NoInfer<At<TPath, P, S>> & TState & ValuesOf<TQueries>,
		before: (NoInfer<At<TPath, P, S>> & ValuesOf<TQueries>) | undefined,
	) => TStarts;
	readonly state?: TState;
	readonly title?: Words<TQueries, NoInfer<At<TPath, P, S>>>;
	readonly view?: (
		h: Html.H<SetOrGoTo>,
		shown: Doing<TState> & NoInfer<At<TPath, P, S>> & Reading & TState & Titled & ValuesOf<TQueries> & WithSession<NoInfer<TWho>>,
	) => C;
	readonly who?: WhoFor<TWho, TQueries, C | F, StartedNeeds<TStarts>>;
}
