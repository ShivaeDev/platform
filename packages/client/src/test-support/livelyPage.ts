import { Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { makeAuth } from "#adapters/makeAuth.ts";
import { asResult } from "#ui/asResult.ts";
import { connect } from "#ui/connect.ts";
import { page } from "#ui/page.ts";
import { part } from "#ui/part.ts";

const Guests = contract("guests", {
	queries: [query("count", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.Int })],
});
const { api } = connect({ guests: Guests });
const auth = makeAuth();

const Count = part("Count", {
	queries: () => ({ count: asResult(api.guests.count.query()) }),
	view: (h, { count }) =>
		h.h1(AsyncResult.match(count, { onFailure: () => "?", onInitial: () => "Guests", onSuccess: ({ value }) => `${value} guests` })),
});

const Entrance = Html.component({
	message: Schema.Struct({}),
	model: Schema.Null,
	name: "Entrance",
	reads: { session: UiAtom.share(auth.session.atom, { name: "Entering" }) },
}).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => h.p(AsyncResult.isInitial(h.reads.session) ? "Come in" : "Welcome back"),
});

// What everybody may read, with a number and a greeting that only the browser can know.
export const livelyPage = page("/about", { prerendered: true, title: "About us", view: (h) => h.main(Count(h), Entrance(h, {})), who: "anybody" });
