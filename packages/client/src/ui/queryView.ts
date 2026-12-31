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
import { Offered, type OfferedPage, Taken } from "#ui/offeredPage.ts";
import { isDenied, readFailure } from "#ui/readFailure.ts";

const Message = UiSchema.TaggedEnum({ AskedAgain: {}, Changed: {}, Took: {} });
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
	readonly title?: string;
	readonly view: (h: Html.H<Message>, values: Values<TQueries>, reading: Reading<TProps>) => C;
}

type Placed<TProps> = { readonly key?: string } & (unknown extends TProps ? { readonly props?: undefined } : { readonly props: TProps });

export interface QueryView<TProps, out R = never> {
	readonly queries: (props: TProps) => Queries;
	<Msg>(h: Html.H<Msg>, placed: Placed<TProps>): View.Content<Msg, AtomRegistry.AtomRegistry | R>;
}

interface Asked {
	readonly given: unknown;
	readonly stays: boolean;
}

interface Reads {
	readonly look: LookOfReads;
	readonly offered: OfferedPage | undefined;
}

function failed(h: Html.H<Message>, { look, offered }: Reads, { cause, waiting }: Extract<Answers, { _tag: "Failed" }>, definition: Shown) {
	const { failures, title: heading } = definition;
	const { message, outdated, retries } = readFailure(cause, { failures }, look.words);
	const part = { heading, message, whole: heading !== undefined };
	if (outdated && offered !== undefined) {
		return look.failure(h, { ...part, retry: Message.Took(), retrying: offered.taking, retryLabel: offered.action });
	}
	return look.failure(h, { ...part, retry: retries ? Message.AskedAgain() : undefined, retrying: waiting, retryLabel: "Retry" });
}

type Shown = Definition<unknown, Queries, View.Content<Message> | false | string> & Pick<FailureChoices, "failures">;

// Shows what a contract's queries answer, and says so while they are on their way or cannot be read. As a page it opens once they have
// answered, and until then the page before it stays. Its `title` names the window, and heads the page when that cannot be read.
export function queryView<const TQueries extends Queries, C extends Drawn, TProps = unknown>(
	definition: Definition<TProps, TQueries, C> &
		Omit<FailuresOption<ErrorIn<TQueries[keyof TQueries]>, void, { readonly message: string }, false>, "silent">,
): QueryView<TProps, View.Requirements<C>>;
export function queryView(definition: Shown): QueryView<unknown> {
	const { name, queries, title, view } = definition;
	const Answered = UiAtom.family(
		Atom.family(({ given, stays }: Asked) =>
			answersOf(queries(given), (query) => tellingRefreshes(watched(query), { failures: definition.failures, showsOther: stays })),
		),
		{ name: `${name}Answers` },
	);
	const Component = Html.component({
		message: Message,
		model: Schema.Struct({ before: Schema.NullOr(Schema.Any) }),
		name,
		props: Schema.Struct({ given: Schema.Any }),
		reads: {
			answers: {
				provider: Answered,
				select: ({ before }: { readonly before: unknown }, { given }: { readonly given: unknown }) => ({ given, stays: before !== null }),
			},
			look: Look,
			offered: Offered,
		},
	}).make({
		head: () => (title === undefined ? [] : [Head.title(title)]),
		init: () => ({ before: null }),
		onPropsChange: () => Message.Changed(),
		update: {
			AskedAgain: ($) => $.run(Answered.refresh({ given: $.props.given, stays: $.model.before !== null })),
			// What the last props had brought is still in `reads` here, and stays on the screen until the new ones bring theirs.
			Changed: ($) => ($.reads.answers._tag === "Read" ? $.set({ before: $.reads.answers.values }) : $.model),
			Took: ($) => $.run(Taken.set(undefined)),
		},
		view: (h, { before }) => {
			const { answers, look } = h.reads;
			const values = answers._tag === "Read" ? answers.values : before;
			if (values === null || (answers._tag === "Failed" && isDenied(answers.cause))) {
				return answers._tag === "Failed" ? failed(h, h.reads, answers, definition) : look.loading(h);
			}
			const waiting = answers._tag === "Reading" || answers.waiting;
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
