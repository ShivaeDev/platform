import type { Effect } from "effect";
import { Headers } from "effect/http";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { withSubject } from "@shivaedev/contract/subjectHeader.ts";
import type { Page } from "#test/notes-app/page.ts";

export type Question = "diary" | "every note" | "journal" | "notes" | "published notes" | "theme" | "title" | "unguarded notes" | "visit";

export interface Asked {
	readonly headers?: Readonly<Record<string, string>>;
	readonly of: string;
	readonly subject?: string;
}

export function ask(page: Page, question: Question, asked: Asked): Effect.Effect<string, unknown> {
	const options = { headers: withSubject(Headers.fromInput(asked.headers), asked.subject) ?? {} };
	switch (question) {
		case "diary":
			return page.call((client) => client("coaching.diary", undefined, options));
		case "every note":
			return page.call((client) => client("notes.all", undefined, options));
		case "journal":
			return page.call((client) => client("coaching.note", undefined, options));
		case "notes":
			return page.call((client) => client("notes.own", { owner: asked.of }, options));
		case "published notes":
			return page.call((client) => client("published.own", { owner: asked.of }, options));
		case "theme":
			return page.call((client) => client("theme.current", {}, options));
		case "title":
			return page.call((client) => client("accounts.title", undefined, options));
		case "unguarded notes":
			return page.call((client) => client("unguarded.everything", {}, options));
		case "visit":
			return page.call((client) => client("visits.read", { together: false }, options));
	}
}

export function live({ api }: Page, question: Question, { headers, of, subject }: Asked): Atom.Atom<AsyncResult.AsyncResult<string, unknown>> {
	const options = { ...(headers === undefined ? {} : { headers }), ...(subject === undefined ? {} : { subject }) };
	switch (question) {
		case "diary":
			return api.coaching.diary.query(undefined, options);
		case "every note":
			return api.notes.all.query(undefined, options);
		case "journal":
			return api.coaching.note.query(undefined, options);
		case "notes":
			return api.notes.own.query({ owner: of }, options);
		case "published notes":
			return api.published.own.query({ owner: of }, options);
		case "theme":
			return api.theme.current.query({}, options);
		case "title":
			return api.accounts.title.query(undefined, options);
		case "unguarded notes":
			return api.unguarded.everything.query({}, options);
		case "visit":
			return api.visits.read.query({ together: false }, options);
	}
}
