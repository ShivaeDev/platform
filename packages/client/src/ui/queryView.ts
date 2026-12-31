import { Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { FailuresOption } from "#failureChoices.ts";
import type { Asks } from "#ui/Asks.ts";
import type { Queries } from "#ui/answers.ts";
import { type AnswersShown, answersView, type Reading, type Tagged } from "#ui/answersView.ts";
import type { GoTo } from "#ui/GoTo.ts";
import type { ChecksOf, ForHolder, Granted, HolderOf, PermissionsOf, SignInFor } from "#ui/needs.ts";
import { Permitted } from "#ui/Permitted.ts";

const Given = Schema.declare((value): value is object => typeof value === "object" && value !== null);

type ResultIn<TQuery> = TQuery extends Atom.Atom<infer TResult> ? TResult : never;
type ValueIn<TQuery> = TQuery extends null ? null : ResultIn<TQuery> extends AsyncResult.AsyncResult<infer A, unknown> ? A : never;
export type ErrorIn<TQuery> = ResultIn<TQuery> extends AsyncResult.AsyncResult<unknown, infer E> ? E : never;

export type Values<TQueries> = { readonly [K in keyof TQueries]: ValueIn<TQueries[K]> };

export type Words<TQueries, TProps> = string | ((shown: TProps & Values<TQueries>) => string);

type Taking<TEvent extends Tagged, Msg> = { readonly [Tag in TEvent["_tag"]]: (event: Extract<TEvent, { readonly _tag: Tag }>) => Msg };

// What a view is given and what it reads arrive together, so the two share no name.
type NameOf<TTwice> = [TTwice] extends [never] ? string : `rename the query ${TTwice & string}: the view already gets a ${TTwice & string}`;

interface Definition<TProps, TQueries, C, TEvent extends Tagged, TWho> {
	readonly description?: Words<TQueries, TProps>;
	readonly events?: Schema.Codec<TEvent, unknown>;
	readonly name: NameOf<Extract<keyof TQueries, keyof Reading | keyof TProps>>;
	readonly queries: (props: TProps) => TQueries;
	readonly title?: Words<TQueries, TProps>;
	readonly view: (h: Html.H<Asks | TEvent>, shown: Reading & TProps & Values<TQueries>) => C;
	readonly who?: TWho;
}

type Placed<TProps, TEvent extends Tagged, Msg> = { readonly key?: string } & (unknown extends TProps
	? { readonly props?: undefined }
	: { readonly props: TProps }) &
	([TEvent] extends [never] ? { readonly onEmit?: undefined } : { readonly onEmit: Taking<TEvent, Msg> });

export type QueryView<TProps, out R = never, TEvent extends Tagged = never> = <Msg>(
	h: Html.H<Msg>,
	placed: Placed<TProps, TEvent, Msg>,
) => View.Content<Msg, AtomRegistry.AtomRegistry | R>;

type AnyDefinition = Omit<AnswersShown<object, Tagged>, "events" | "props"> &
	Partial<Pick<AnswersShown<object, Tagged>, "events">> & { readonly who?: Permission };

// Shows what a contract's queries answer, and says so while they are on their way or cannot be read. As a page it opens once they have
// answered, and until then the page before it stays. Its `title` names the window, and heads the page when that cannot be read. Whoever
// does not hold the permission in `who` gets nothing, and nothing is read for them.
export function queryView<
	const TQueries extends Queries,
	C extends View.Children<Asks | TEvent, unknown> | View.Content<Asks | TEvent, unknown> | false | string,
	TProps = unknown,
	TEvent extends Tagged = never,
	const TWho extends Permission | undefined = undefined,
>(
	definition: Definition<TProps, TQueries, C, TEvent, TWho> &
		Omit<FailuresOption<ErrorIn<TQueries[keyof TQueries]>, void, { readonly message: string }, false>, "silent">,
): QueryView<
	TProps,
	SignInFor<ChecksOf<TQueries[keyof TQueries]>> | Exclude<HolderOf<PermissionsOf<TQueries>> | View.Requirements<C>, ForHolder<Granted<TWho>>>,
	TEvent
>;
export function queryView({ who, ...definition }: AnyDefinition): QueryView<object, GoTo, Tagged> {
	const Answers = answersView({ events: Schema.Never, ...definition, props: Given });
	return <Msg>(h: Html.H<Msg>, { props = {}, ...placed }: Placed<object | undefined, Tagged, Msg>) => {
		const part = Answers(h, { ...placed, props });
		return who === undefined ? part : Permitted(h, { key: `${definition.name} ${placed.key ?? ""}`, part, permission: who });
	};
}
