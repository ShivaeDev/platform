import { Equal, Schema } from "effect";
import { Head, UiStruct } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import { UNEXPECTED_WORDING } from "@shivaedev/errors/BoundaryWording.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { drawsWith, inbox } from "#adapters/inbox.ts";
import type { AnswersShown, Tagged } from "#ui/AnswersShown.ts";
import { Asks } from "#ui/Asks.ts";
import { Asked, asksOther } from "#ui/answers.ts";
import { answersFor } from "#ui/answersFor.ts";
import { failedAnswers } from "#ui/failedAnswers.ts";
import { firstStep, newStep, type Read } from "#ui/firstStep.ts";
import { GoTo } from "#ui/GoTo.ts";
import { heldFor, placedWith, type Standing } from "#ui/held.ts";
import { Look } from "#ui/look.ts";
import { newName } from "#ui/newName.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import { Offered, Taken } from "#ui/offeredPage.ts";
import { type Drawing, oneElement } from "#ui/oneElement.ts";
import { own } from "#ui/own.ts";
import { ReadNext } from "#ui/ReadNext.ts";
import { refreshSaid } from "#ui/refreshSaid.ts";
import { SendingsOf } from "#ui/Sendings.ts";
import { StandsAt } from "#ui/StandsAt.ts";
import { saidOf } from "#ui/saidOf.ts";
import { startedCommand } from "#ui/startedCommand.ts";
import { type State, steps } from "#ui/steps.ts";

const isOwn = Schema.is(Asks);

interface Placed<TProps, Msg> {
	readonly at?: Standing;
	readonly framed?: boolean | undefined;
	readonly key?: string;
	readonly onEmit?: ((event: Tagged) => Msg) | undefined;
	readonly props: TProps;
}

export function answersView<TProps extends object, TEvent extends Tagged>(definition: AnswersShown<TProps, TEvent>) {
	const { description, events, isPart = false, name, starts, props: Given, queries, state = {}, title, view } = definition;
	const Answered = answersFor(name, definition.failures);

	function asking({ before, state: held }: { readonly before: unknown; readonly state: State }, given: TProps) {
		return new Asked(queries({ ...held, ...given }), before !== null);
	}
	const isEvent = Schema.is(events);
	const Answers = Html.component({
		events,
		message: Schema.Union([Asks, events]),
		model: heldFor(state),
		name,
		props: placedWith(Given),
		reads: {
			answers: {
				...(starts && { onChange: () => Asks.QueryRead() }),
				provider: Answered,
				select: (model: { readonly before: unknown; readonly state: State }, { given }: { readonly given: TProps }) => asking(model, given),
			},
			look: Look,
			offered: Offered,
			pageAt: { optional: true, provider: StandsAt },
			sendings: { provider: SendingsOf, select: ({ me }: { readonly me: string }) => me },
		},
	}).make({
		head: ({ model, props, reads }) => {
			const values = reads.answers._tag === "Read" ? reads.answers.values : model.before;
			const named = saidOf(title, values, props.given) ?? (title !== undefined && reads.answers._tag === "Failed" ? NOT_OPENED : undefined);
			const told = saidOf(description, values, props.given);
			return [...(named ? [Head.title(named)] : []), ...(told ? [HtmlHead.meta({ content: told, name: "description" })] : [])];
		},
		init: ($) => {
			const first = $.set({ asked: false, before: null, me: newName(), read: undefined, state });
			return starts === undefined ? first : first.run(ReadNext.make());
		},
		onPropsChange: ({ given }, { given: before }) =>
			Equal.equals(given, before)
				? undefined
				: Asks.QueryChanged({ other: asksOther(queries({ ...state, ...before }), queries({ ...state, ...given })) }),
		subscriptions: ({ model }) => [inbox<Asks | TEvent>(model.me)],
		update: ($, message) => {
			if (!isOwn(message)) {
				return $.emit(message);
			}
			const { answers, sendings } = $.reads;
			function stepped({ commands, fields }: { readonly commands: readonly unknown[]; readonly fields: object }) {
				const next = UiStruct.evolve($.model.state, fields);
				const stays = asking($.model, $.props.given).asksLike(asking({ before: null, state: next }, $.props.given));
				const shown = !stays && answers._tag === "Read" ? answers.values : $.model.before;
				const isOther = asksOther(queries({ ...$.model.state, ...$.props.given }), queries({ ...next, ...$.props.given }));
				const kept = isOther ? { before: null, read: undefined } : { before: shown, read: $.model.read };
				const step = $.evolve({ before: () => kept.before, read: () => kept.read, state: () => next })
					.run(...commands.filter((each) => !isEvent(each)).map(startedCommand))
					.emit(...commands.filter(isEvent));
				const isPressedAgain = answers._tag === "Failed" && Object.keys(fields).length > 0 && Equal.equals(next, $.model.state);
				return isPressedAgain ? step.run(Answered.refresh(asking($.model, $.props.given))) : step;
			}
			return Asks.match(message, {
				PageLeft: ({ _tag, ...to }) => $.run(GoTo.make({ from: $.reads.pageAt, ...to })),
				QueryAsked: () => $.evolve({ asked: () => answers._tag === "Read" }).run(Answered.refresh(asking($.model, $.props.given))),
				// What the last props had brought is still in `reads` here, and stays on the screen until the new ones bring theirs. A part with other
				// props is about something else, as is a page for another person, and nothing of the last one may stand under the new name.
				QueryChanged: ({ other }) => {
					const stays = answers._tag === "Read" ? answers.values : $.model.before;
					const next = $.evolve({ asked: () => false, before: () => (isPart || other ? null : stays), read: (read) => (other ? undefined : read) });
					return starts === undefined ? next : next.run(ReadNext.make());
				},
				QueryRead: () => {
					if (starts === undefined || answers._tag !== "Read" || answers.waiting) {
						return $.model;
					}
					const now = { ...$.props.given, ...answers.values };
					const last = trusted<Read | undefined>($.model.read);
					const does = own(() =>
						starts({ ...$.model.state, ...now, ...steps, coming: sendings.coming, sending: sendings.sending }, trusted(last?.now)),
					);
					const step = newStep(firstStep(does), last?.sent ?? []);
					const goes = step.goes.map(({ _tag, ...to }) => GoTo.make({ from: $.reads.pageAt, ...to }));
					return stepped(step)
						.evolve({ read: () => ({ now, sent: step.sent }) })
						.run(...goes);
				},
				QueryTook: () => $.run(Taken.set(undefined)),
				Stepped: stepped,
			});
		},
		view: (h, { asked: isAsked, before, me, state: held }) => {
			drawsWith(h, me, h.reads.pageAt);
			const { answers, look, sendings } = h.reads;
			const { at, framed, given } = h.props;
			const values = answers._tag === "Read" ? answers.values : before;
			if (values === null || (answers._tag === "Failed" && answers.denied)) {
				return answers._tag === "Failed" ? failedAnswers(h, h.reads, answers, { definition, framed }) : look.loading(h);
			}
			const waiting = answers._tag === "Reading" || answers.waiting;
			const reading = { refresh: Asks.QueryAsked(), refreshing: waiting };
			const { coming, sending } = sendings.drawsAnew();
			const drawn = view(h, { ...held, ...given, ...values, ...reading, ...steps, coming, sending }, at);
			return oneElement(h, trusted<Drawing<Asks | TEvent>>(drawn), isAsked && refreshSaid(h, answers));
		},
	});
	return <Msg>(h: Html.H<Msg>, { at, framed = false, key, onEmit, props }: Placed<TProps, Msg>) =>
		Answers(h, {
			...(isPart && { fallback: () => h.p.attr("role", "alert").children(UNEXPECTED_WORDING) }),
			key,
			onEmit: (event: Tagged) => onEmit?.(event),
			props: { at, framed, given: props },
		});
}
