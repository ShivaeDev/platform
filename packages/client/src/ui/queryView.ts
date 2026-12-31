import { Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Head, UiAtom, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { FailureChoices, FailuresOption } from "#failureChoices.ts";
import { type Answers, answersOf, type Queries, watched } from "#ui/answers.ts";
import { tellingRefreshes } from "#ui/failedRefreshes.ts";
import { Look, type LookOfReads } from "#ui/look.ts";
import { readFailure } from "#ui/readFailure.ts";

const Message = UiSchema.TaggedEnum({ AskedAgain: {} });
type Message = typeof Message.Type;

type ResultIn<TQuery> = TQuery extends Atom.Atom<infer TResult> ? TResult : never;
type ValueIn<TQuery> = ResultIn<TQuery> extends AsyncResult.AsyncResult<infer A, unknown> ? A : never;
type ErrorIn<TQuery> = ResultIn<TQuery> extends AsyncResult.AsyncResult<unknown, infer E> ? E : never;

type Values<TQueries> = { readonly [K in keyof TQueries]: ValueIn<TQueries[K]> };

interface Reading<TProps> {
	readonly props: TProps;
	readonly refresh: Message;
	readonly refreshing: boolean;
}

type Drawn = View.Content<Message, unknown> | false | string;

interface Definition<TProps, TQueries, C> {
	readonly name: string;
	readonly queries: (props: TProps) => TQueries;
	// Makes it a page: the title of the window, and the heading where the page cannot be read.
	readonly title?: string;
	readonly view: (h: Html.H<Message>, values: Values<TQueries>, reading: Reading<TProps>) => C;
}

type Placed<TProps> = { readonly key?: string } & (unknown extends TProps ? { readonly props?: undefined } : { readonly props: TProps });

export interface QueryView<TProps, out R = never> {
	readonly queries: (props: TProps) => Queries;
	<Msg>(h: Html.H<Msg>, placed: Placed<TProps>): View.Content<Msg, AtomRegistry.AtomRegistry | R>;
}

function failed(h: Html.H<Message>, look: LookOfReads, answers: Extract<Answers, { _tag: "Failed" }>, { failures, title }: Shown) {
	const { message, retries } = readFailure(answers.cause, { failures }, look.words);
	return look.failure(h, {
		heading: title,
		message,
		retry: retries ? Message.AskedAgain() : undefined,
		retrying: answers.waiting,
		whole: title !== undefined,
	});
}

type Shown = Definition<unknown, Queries, View.Content<Message> | false | string> & Pick<FailureChoices, "failures">;

// Shows what a contract's queries answer, and says so while they are on their way or cannot be read. As a page it opens once they have
// answered, and until then the page before it stays.
export function queryView<const TQueries extends Queries, C extends Drawn, TProps = unknown>(
	definition: Definition<TProps, TQueries, C> &
		Omit<FailuresOption<ErrorIn<TQueries[keyof TQueries]>, void, { readonly message: string }, false>, "silent">,
): QueryView<TProps, View.Requirements<C>>;
export function queryView(definition: Shown): QueryView<unknown> {
	const { name, queries, title, view } = definition;
	const Answered = UiAtom.family(
		Atom.family((props: unknown) => answersOf(queries(props), (query) => tellingRefreshes(watched(query), definition.failures))),
		{ name: `${name}Answers` },
	);
	const Component = Html.component({
		message: Message,
		model: Schema.Null,
		name,
		props: Schema.Struct({ given: Schema.Any }),
		reads: { answers: { provider: Answered, select: (_: null, { given }: { readonly given: unknown }) => given }, look: Look },
	}).make({
		head: () => (title === undefined ? [] : [Head.title(title)]),
		init: () => null,
		update: ($) => $.run(Answered.refresh($.props.given)),
		view: (h) => {
			const { answers, look } = h.reads;
			if (answers._tag === "Reading") {
				return look.loading(h);
			}
			if (answers._tag === "Failed") {
				return failed(h, look, answers, definition);
			}
			const { values, waiting } = answers;
			return h.div
				.attr("style", "display:contents")
				.children(view(h, values, { props: h.props.given, refresh: Message.AskedAgain(), refreshing: waiting }));
		},
	});
	return Object.assign(
		<Msg>(h: Html.H<Msg>, { key, props }: Placed<unknown>) => Component(h, { ...(key === undefined ? {} : { key }), props: { given: props } }),
		{
			queries,
		},
	);
}
