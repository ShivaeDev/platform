import { Equal, Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { Head, UiAtom } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import type { FailureChoices } from "#failureChoices.ts";
import { Asks } from "#ui/Asks.ts";
import { type Answers, answersOf, type Queries, watched } from "#ui/answers.ts";
import { failedAnswers } from "#ui/failedAnswers.ts";
import { tellingRefreshes } from "#ui/failedRefreshes.ts";
import { GoTo } from "#ui/GoTo.ts";
import { Look } from "#ui/look.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import { Offered, Taken } from "#ui/offeredPage.ts";
import { partsShown, type Shown } from "#ui/partsShown.ts";
import { isDenied } from "#ui/readFailure.ts";
import { UNSEEN } from "#ui/unseen.ts";

const isOwn = Schema.is(Asks);
// Where the view stands, for one that is a whole page.
const Standing = Schema.Struct({ href: Schema.String, session: Schema.NullOr(RememberedSession) });

export interface Tagged {
	readonly _tag: string;
}

export interface Reading {
	readonly refresh: Asks;
	readonly refreshing: boolean;
}

type Answered = Readonly<Record<string, unknown>>;
type Words<TProps> = string | ((shown: Answered & TProps) => string);

interface OfPage {
	readonly goTo: (href: string, how?: { readonly instead?: boolean }) => Asks;
	readonly session: RememberedSession | null;
}

export interface AnswersShown<TProps extends object, TEvent extends Tagged> {
	readonly description?: Words<TProps> | undefined;
	readonly events: Schema.Codec<TEvent, unknown>;
	readonly failures?: FailureChoices["failures"];
	readonly name: string;
	readonly props: Schema.Codec<TProps, unknown>;
	readonly queries: (props: TProps) => Queries;
	readonly title?: Words<TProps> | undefined;
	readonly view: (h: Html.H<Asks | TEvent>, shown: Answered & Reading & TProps, whole: OfPage | undefined) => Shown<Asks | TEvent>;
}

interface Placed<TProps, Msg> {
	readonly at?: typeof Standing.Type;
	readonly framed?: boolean | undefined;
	readonly key?: string;
	readonly onEmit?: Readonly<Record<string, (event: Tagged) => Msg>> | undefined;
	readonly props: TProps;
}

interface Asked<TProps> {
	readonly given: TProps;
	readonly stays: boolean;
}

// Whoever sees the page sees the new answers. A failed refresh has a notice of its own.
function refreshSaid<M>(h: Html.H<M>, answers: Answers) {
	return h.p
		.attrs({ "aria-live": "polite", style: UNSEEN })
		.children(answers._tag === "Read" && !answers.waiting && !answers.stale ? "Up to date." : "");
}

export function answersView<TProps extends object, TEvent extends Tagged>(definition: AnswersShown<TProps, TEvent>) {
	const { description, events, name, props: Given, queries, title, view } = definition;
	function said(words: Words<TProps> | undefined, values: Answered | null, given: TProps) {
		if (typeof words !== "function") {
			return words;
		}
		return values === null ? undefined : words({ ...given, ...values });
	}
	const Answered = UiAtom.family(
		Atom.family(({ given, stays }: Asked<TProps>) =>
			answersOf(queries(given), (query) => tellingRefreshes(watched(query), { failures: definition.failures, showsOther: stays })),
		),
		{ name: `${name}Answers` },
	);
	const Component = Html.component({
		events,
		message: Schema.Union([Asks, events]),
		model: Schema.Struct({ asked: Schema.Boolean, before: Schema.NullOr(Schema.Record(Schema.String, Schema.Any)) }),
		name,
		props: Schema.Struct({ at: Schema.UndefinedOr(Standing), framed: Schema.Boolean, given: Given }),
		reads: {
			answers: {
				provider: Answered,
				select: ({ before }: { readonly before: unknown }, { given }: { readonly given: TProps }) => ({ given, stays: before !== null }),
			},
			look: Look,
			offered: Offered,
		},
	}).make({
		head: ({ model, props, reads }) => {
			const values = reads.answers._tag === "Read" ? reads.answers.values : model.before;
			const named = said(title, values, props.given) ?? (title !== undefined && reads.answers._tag === "Failed" ? NOT_OPENED : undefined);
			const told = said(description, values, props.given);
			return [...(named ? [Head.title(named)] : []), ...(told ? [HtmlHead.meta({ content: told, name: "description" })] : [])];
		},
		init: () => ({ asked: false, before: null }),
		onPropsChange: ({ given }, before) => (Equal.equals(given, before.given) ? undefined : Asks.QueryChanged()),
		update: ($, message) => {
			if (!isOwn(message)) {
				return $.emit(message);
			}
			return Asks.match(message, {
				PageLeft: ({ _tag, ...to }) => $.run(GoTo.make(to)),
				QueryAsked: () =>
					$.evolve({ asked: $.reads.answers._tag === "Read" }).run(Answered.refresh({ given: $.props.given, stays: $.model.before !== null })),
				QueryChanged: () => ($.reads.answers._tag === "Read" ? $.set({ asked: false, before: $.reads.answers.values }) : $.model),
				QueryTook: () => $.run(Taken.set(undefined)),
			});
		},
		view: (h, { asked, before }) => {
			const { answers, look } = h.reads;
			const { at, framed, given } = h.props;
			const values = answers._tag === "Read" ? answers.values : before;
			if (values === null || (answers._tag === "Failed" && isDenied(answers.cause))) {
				return answers._tag === "Failed" ? failedAnswers(h, h.reads, answers, { definition, framed }) : look.loading(h);
			}
			const waiting = answers._tag === "Reading" || answers.waiting;
			const reading = { refresh: Asks.QueryAsked(), refreshing: waiting };
			const whole = at && {
				goTo: (href: string, { instead }: { readonly instead?: boolean } = {}) => Asks.PageLeft({ from: at.href, href, instead }),
				session: at.session,
			};
			return h.div
				.attr("style", "display:contents")
				.children(...partsShown(h, view(h, { ...given, ...values, ...reading }, whole)), asked && refreshSaid(h, answers));
		},
	});
	return <Msg>(h: Html.H<Msg>, { at, framed = false, key, onEmit, props }: Placed<TProps, Msg>) =>
		Component(h, { key, onEmit: (event: Tagged) => onEmit?.[event._tag]?.(event), props: { at, framed, given: props } });
}
