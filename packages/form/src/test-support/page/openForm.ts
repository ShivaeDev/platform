import { Cause, Context, Effect, Layer, Queue, Scheduler, Schema, Stream } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Component, MessageLog, Route, Router, Subscription, UiSchema, type View } from "effect/ui";
import { BrowserHost, Html, HtmlFiles, HtmlScheduler } from "effect/ui/html";
import type { DraftSession } from "@shivaedev/client/adapters/draftSession.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { GoTo } from "@shivaedev/client/ui/GoTo.ts";
import { nearestServices } from "@shivaedev/client/ui/nearestServices.ts";
import { NoticeCorner } from "@shivaedev/client/ui/noticeCorner.ts";
import { noticeServices } from "@shivaedev/client/ui/noticeServices.ts";
import { PersonDrafts } from "@shivaedev/client/ui/PersonDrafts.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { SendServices } from "@shivaedev/client/ui/Sending.ts";
import { VisitorEmail } from "@shivaedev/client/ui/VisitorEmail.ts";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";

// `turn` counts how often the page has moved on to its next record or handed the form a newer one.
export type Content = (h: Html.H<never>, turn: number) => View.Content<never, AtomRegistry.AtomRegistry | SendCommand>;

const Place = Route.union({ Another: Route.make("/another"), Form: Route.make("/") });
const Moved = UiSchema.TaggedEnum({ Turned: {}, Went: { place: Place } });

const { client } = connect({});
const calls = Layer.effectContext(AtomRegistry.AtomRegistry.use((registry) => AtomRegistry.getResult(registry, client.runtime)));

export const openFormPage = Effect.fnUntraced(function* (content: Content, drafts: DraftSession | undefined, files?: HtmlFiles.Files) {
	let asked = 0;
	const turns = yield* Queue.unbounded<typeof Moved.Type>();
	const Shown = Html.component({ message: Schema.Never, model: Schema.Null, name: "Shown", props: Schema.Struct({ turn: Schema.Number }) }).make({
		init: () => null,
		update: ($) => $.model,
		view: (h) => h.div.attr("data-turn", `${h.props.turn}`).children(content(h, h.props.turn)),
	});
	const Page = Html.component({ message: Moved, model: Schema.Struct({ place: Place, turn: Schema.Number }), name: "Page" }).make({
		init: () => ({ place: Place.Form(), turn: 0 }),
		subscriptions: ({ model }) => [
			Subscription.make("turns", [], () => Stream.fromQueue(turns)),
			Router.subscription(Place, model.place, (place) => Moved.Went({ place })),
		],
		update: {
			Turned: ($) => $.evolve({ turn: (turn) => turn + 1 }),
			Went: ($, { place }) => $.evolve({ place }),
		},
		view: (h, { place, turn }) => h.div(place._tag === "Form" ? Shown(h, { props: { turn } }) : h.p("Another page"), NoticeCorner(h, {})),
	});
	const layers = noticeServices(() => "Something went wrong. Try again.", nearestServices<SendServices>()).pipe(
		Layer.provideMerge(
			Layer.mergeAll(
				GoTo.toLayer(() => Effect.void),
				calls,
				Reactivity.layer,
				Layer.effect(PageRegistry, AtomRegistry.AtomRegistry),
				Layer.succeed(PersonDrafts, drafts),
				Layer.succeed(VisitorEmail, drafts === undefined ? { value: "" } : undefined),
			),
		),
		Layer.provideMerge(AtomRegistry.layer),
	);
	const root = document.body.appendChild(document.createElement("div"));
	yield* Effect.addFinalizer(() => Effect.sync(() => root.remove()));
	const history = Router.memoryHistory("/");
	const scheduler = HtmlScheduler.make();
	const crashes: unknown[] = [];
	const crashLog = Layer.succeed(MessageLog.MessageLog, {
		enabled: true,
		record: (entry) => {
			if (entry._tag === "Failed") {
				crashes.push(Cause.squash(entry.cause));
			}
		},
	});
	const services = yield* Layer.build(
		Layer.mergeAll(layers, Router.memory({ history, routes: Place }), crashLog).pipe(
			Layer.provideMerge(Layer.succeed(Scheduler.Scheduler, scheduler)),
		),
	);
	const router = Context.get(services, Router.Router);
	yield* Layer.build(
		Layer.provide(
			BrowserHost.mount(files === undefined ? Page : Component.provide(Page, Layer.succeed(HtmlFiles.Files, files)), {}, root),
			Layer.succeedContext(services),
		),
	);
	const background = Effect.promise(() => Effect.runPromise(Effect.yieldNowWith(1), { scheduler }));
	// Background work waits until nothing else of the page is queued, so once it runs the page has done all it can by itself.
	const idle = Effect.andThen(
		background,
		Effect.suspend(() => (crashes.length === 0 ? Effect.void : Effect.die(crashes[0]))),
	);
	yield* idle;
	return {
		goesBack: router.back,
		history: () => JSON.stringify(history.entries().length > 1 ? [history.current().state] : []),
		idle,
		isTurning: () => (root.querySelector<HTMLElement>("[data-turn]")?.dataset.turn ?? `${asked}`) !== `${asked}`,
		opensAnother: router.push(Place.Another()),
		root,
		turns: Effect.suspend(() => {
			asked += 1;
			return Queue.offer(turns, Moved.Turned());
		}),
	};
});
