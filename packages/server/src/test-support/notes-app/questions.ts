import type { Effect } from "effect";
import { Headers } from "effect/http";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import type { Page } from "#test/notes-app/page.ts";

export interface Asked {
	readonly of: string;
	readonly subject?: string;
}

type View = Atom.Atom<AsyncResult.AsyncResult<string, unknown>>;
type Client = Parameters<Parameters<Page["call"]>[0]>[0];
interface Options {
	readonly headers: Headers.Input;
}
interface Viewed {
	readonly subject?: string;
}

// What a person can ask the app: once, with a call, or for as long as a page is open, with a live view.
const QUESTIONS = {
	"caller's address": [(client, options) => client("unguarded.address", {}, options), (api, options) => api.unguarded.address.query({}, options)],
	diary: [(client, options) => client("coaching.diary", undefined, options), (api, options) => api.coaching.diary.query(undefined, options)],
	"every note": [(client, options) => client("notes.all", undefined, options), (api, options) => api.notes.all.query(undefined, options)],
	forecast: [(client, options) => client("forecast.today", undefined, options), (api, options) => api.forecast.today.query(undefined, options)],
	journal: [(client, options) => client("coaching.note", undefined, options), (api, options) => api.coaching.note.query(undefined, options)],
	notes: [(client, options, owner) => client("notes.own", { owner }, options), (api, options, owner) => api.notes.own.query({ owner }, options)],
	"people here": [
		(client, options) => client("activity.people", undefined, options),
		(api, options) => api.activity.people.query(undefined, options),
	],
	"published notes": [
		(client, options, owner) => client("published.own", { owner }, options),
		(api, options, owner) => api.published.own.query({ owner }, options),
	],
	statements: [
		(client, options) => client("activity.statements", undefined, options),
		(api, options) => api.activity.statements.query(undefined, options),
	],
	theme: [(client, options) => client("theme.current", {}, options), (api, options) => api.theme.current.query({}, options)],
	"unguarded notes": [
		(client, options) => client("unguarded.everything", {}, options),
		(api, options) => api.unguarded.everything.query({}, options),
	],
	visit: [
		(client, options) => client("visits.read", { together: false }, options),
		(api, options) => api.visits.read.query({ together: false }, options),
	],
} satisfies Record<
	string,
	readonly [
		once: (client: Client, options: Options, owner: string) => Effect.Effect<string, unknown>,
		live: (api: Page["api"], options: Viewed, owner: string) => View,
	]
>;

export type Question = keyof typeof QUESTIONS;

export function ask(page: Page, question: Question, { of, subject }: Asked): Effect.Effect<string, unknown> {
	const [once] = QUESTIONS[question];
	return page.call((client) => once(client, { headers: withSubject(Headers.empty, subject) ?? {} }, of));
}

export function live({ api }: Page, question: Question, { of, subject }: Asked): View {
	const [, view] = QUESTIONS[question];
	return view(api, subject === undefined ? {} : { subject }, of);
}
