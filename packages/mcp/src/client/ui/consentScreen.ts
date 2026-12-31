import { Effect, Option, Schema } from "effect";
import { Command, Component, Router, UiSchema, View } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import type { Asks } from "@shivaedev/client/ui/Asks.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Session } from "@shivaedev/client/ui/Session.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { PreconditionFailed } from "@shivaedev/errors/taxonomy.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { type ConsentCalls, type ConsentRequest, consentCalls } from "#client/adapters/consentCalls.ts";
import { appName } from "#client/ui/appName.ts";
import { PAGE_HEADING, pageColumn, SECTION_HEADING } from "#client/ui/pageColumn.ts";
import { programName } from "#client/ui/programRow.ts";

export interface ConsentPowers {
	readonly can?: readonly string[];
}

const NOT_ALLOWED = "That did not work. Connect again from your program.";
const isPerson = Schema.is(Schema.Struct({ user: Schema.Struct({ email: Schema.String, name: Schema.String }) }));

const Message = UiSchema.TaggedEnum({ Answered: {}, Found: { query: Schema.String }, Returned: {}, Settled: { times: Schema.Int } });

// Another site can lay its own window over this page, ask for a double click and close it with the first one, so that the second lands on Allow.
const WaitBeforeAllow = Command.make("WaitBeforeAllow", { args: { times: Schema.Int } }, ({ times }) =>
	Effect.as(Effect.sleep("500 millis"), Message.Settled({ times })),
);

// The server signed the whole query, so it is read from the address itself and not from the fields of a route.
class FindRequest extends Command.Service<FindRequest>()("@shivaedev/mcp/FindRequest", { success: Message }) {
	static readonly layer = this.toLayer(
		Effect.map(
			Router.Router,
			(router) => () => Effect.sync(() => Message.Found({ query: new URL(router.location().url, "http://origin.invalid").search.slice(1) })),
		),
	);
}

const Told = UiSchema.TaggedEnum({ Answered: {} });

function said(h: Html.H<Asks | typeof Told.Type>, title: string, words: string) {
	return Stack(h).children(h.h1.style(PAGE_HEADING).children(title), h.p(words));
}

function fact(h: Html.H<Asks | typeof Told.Type>, label: string, ...content: readonly View.Content<Asks | typeof Told.Type>[]) {
	return h.div(h.dt.class("kit-hint").children(label), h.dd.style({ margin: "0", overflowWrap: "anywhere" }).children(content));
}

interface Asked {
	readonly calls: ConsentCalls;
	readonly can: readonly string[];
	readonly person: unknown;
	readonly query: string;
	readonly settled: boolean;
}

const Question = queryView({
	events: Told,
	name: "ConsentQuestion",
	queries: ({ calls, query }: Asked) => ({ asked: calls.request(query) }),
	title: "Connect a program",
	view: (h, { asked, calls, can, person, query, settled }) => {
		if (asked === "guest") {
			return said(h, "You are here as a guest", "Connecting a program needs an account of your own.");
		}
		if (Option.isNone(asked) || !isPerson(person)) {
			return said(h, "No connection is waiting", "This request is not complete or has expired. Connect again from your program.");
		}
		return question(h, { ...asked.value, calls, can, query, settled, who: person.user });
	},
});

interface Shown extends ConsentRequest {
	readonly calls: ConsentCalls;
	readonly can: readonly string[];
	readonly query: string;
	readonly settled: boolean;
	readonly who: { readonly email: string; readonly name: string };
}

function question(h: Html.H<Asks | typeof Told.Type>, { answersTo, calls, can, name, query, settled, staysConnected, who }: Shown) {
	const app = appName();
	const powers = [`use the tools of ${app} as you`, ...can, ...(staysConnected ? ["stay connected without asking you again"] : [])];
	const answer = {
		name: "Mcp.consent",
		run: (given: Parameters<typeof calls.answers>[0]) =>
			Effect.mapError(calls.answers(given), (refused) =>
				refused._tag === "TooManyRequests" ? refused : new PreconditionFailed({ message: NOT_ALLOWED }),
			),
	};
	function answers(accept: boolean) {
		return { onDone: Told.Answered(), runs: send(answer, { accept, "oauth_query": query }) };
	}
	return Stack(h).children(
		h.h1.style(PAGE_HEADING).children(`Let a program use ${app} as you?`),
		h.dl
			.class("kit-stack")
			.children(
				name === undefined
					? fact(h, "Program", View.text("It gave no name."))
					: fact(h, "Program", programName(h, name), h.span.class("kit-hint").children("It chose this name itself.")),
				fact(h, "Your answer goes to", View.text(answersTo)),
				fact(h, "Signed in as", View.text(`${who.name} · ${who.email}`)),
			),
		h.section(
			h.h2.style(SECTION_HEADING).children("It can"),
			h.ul
				.style({ listStyle: "disc", margin: "0.25rem 0 0", paddingLeft: "1.25rem" })
				.children(powers.map((power) => h.li.key(power).children(power))),
		),
		h.p("What it reads goes to whoever runs the program. You can end this at any time under Connected apps."),
		h.p("Allow only if you started this yourself just now."),
		Row(h).children(Button(h, "Not now", { ...answers(false), variant: "outline" }), Button(h, "Allow", { ...answers(true), disabled: !settled })),
	);
}

const DONE = "You can go back to your program.";

export function consentScreen({ can = [] }: ConsentPowers) {
	const calls = consentCalls();
	return Html.component({
		message: Message,
		model: Schema.Struct({ answered: Schema.Boolean, query: Schema.NullOr(Schema.String), returned: Schema.Int, settled: Schema.Int }),
		name: "ConsentScreen",
		reads: { session: Session },
	})
		.make({
			init: ($) => $.set({ answered: false, query: null, returned: 0, settled: 0 }).run(FindRequest.make()),
			subscriptions: () => [HtmlSubscription.onWindow("focus", Message.Returned())],
			update: {
				Answered: ($) => $.evolve({ answered: true }),
				Found: ($, { query }) => $.evolve({ query }),
				Returned: ($) => $.evolve({ returned: (times) => times + 1 }).run(WaitBeforeAllow.make({ times: $.model.returned + 1 })),
				Settled: ($, { times }) => $.evolve({ settled: times }),
			},
			view: (h, { answered, query, returned, settled }) => {
				if (answered) {
					return pageColumn(h, "28rem").children(Stack(h).children(h.h1.style(PAGE_HEADING).children("Done."), h.p(DONE)));
				}
				const props = { calls, can, person: h.reads.session, query: query ?? "", settled: settled === returned };
				return pageColumn(h, "28rem").children(query !== null && Question(h, { onEmit: { Answered: () => Message.Answered() }, props }));
			},
		})
		.pipe(Component.provide(FindRequest.layer));
}
