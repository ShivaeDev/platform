import { type Cause, Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { causeWords } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { clientContract } from "#clientContract.ts";
import { makeClient } from "#makeClient.ts";
import { hostOf } from "#test/notes/host.ts";
import { openDevice } from "#test/notes/openDevice.ts";
import { sentence } from "#test/notes/page.ts";
import type { NotesApp } from "#test/notes/story.ts";

const LOADING = "still loading";
const text = { rejections: { Unauthorized }, success: Schema.String } as const;
const done = { rejections: { Unauthorized }, success: Schema.Void } as const;

// What the app's generator wrote before the deploy. Since then a command and a query are gone, two take other fields, and the lists answer in another shape.
const NotesBefore = clientContract({
	commands: ["archive", "write"],
	middleware: MaybeAuthenticated,
	name: "notes",
	payloads: { archive: { id: Schema.Number }, of: { person: Schema.String }, search: { word: Schema.String }, write: { text: Schema.String } },
	queries: ["lists", "mine", "of", "search"],
	wire: { archive: done, lists: { ...text, success: Schema.Array(Schema.String) }, mine: text, of: text, search: text, write: done },
});

// The host answers a query it does not know with every query it does know.
function reason(cause: Cause.Cause<unknown>) {
	return causeWords(cause, sentence).replace(/Expected \{.+\}/u, "Expected a query of this app");
}

function wordsOf(result: AsyncResult.AsyncResult<unknown, unknown>) {
	if (AsyncResult.isInitial(result)) {
		return LOADING;
	}
	return AsyncResult.isSuccess(result) ? String(result.value) : reason(result.cause);
}

const openOldPage = Effect.fnUntraced(function* (url: string, person: string) {
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const device = yield* openDevice(url, person);
	const made = makeClient({ notes: NotesBefore }, { runtime: device.runtime, url: `${url}/rpc`, webSocketConstructor: device.webSocketConstructor });
	const { notes } = made.api;
	const views = {
		"a search": Atom.map(notes.search.query({ word: "milk" }), wordsOf),
		"alice's notes": Atom.map(notes.of.query({ person: "alice" }), wordsOf),
		"my lists": Atom.map(notes.lists.query(), wordsOf),
		"my notes": Atom.map(notes.mine.query(), wordsOf),
	};
	return {
		commands: { archive: notes.archive.run({ id: 1 }), write: notes.write.run({ text: "From before" }) },
		registry,
		runtime: made.runtime,
		views,
	};
});

type OldPage = Effect.Success<ReturnType<typeof openOldPage>>;

export function oldPageVerbs(app: Pick<NotesApp, "host">, person: string, tell: (line: string) => void) {
	let page: OldPage | undefined;
	const opened = Effect.gen(function* () {
		page ??= yield* openOldPage(hostOf(app).baseUrl, person);
		return page;
	});
	function told(words: string) {
		tell(`${person} ${words} on the page from before the deploy`);
		return opened;
	}
	function untilView(view: keyof OldPage["views"], is: (words: string) => boolean) {
		return Effect.flatMap(opened, ({ registry, views }) =>
			until(AtomRegistry.toStream(registry, views[view]), is, { name: `${view} on the old page` }),
		);
	}
	return {
		opens: (view: keyof OldPage["views"]) =>
			told(`opens ${view}`).pipe(
				Effect.tap(({ registry, views }) => Effect.sync(() => registry.mount(views[view]))),
				Effect.andThen(untilView(view, (words) => words !== LOADING)),
			),
		sends: (command: keyof OldPage["commands"]) =>
			Effect.flatMap(told(`sends the command ${command}`), ({ commands, registry, runtime }) =>
				Effect.matchCause(AtomRegistry.getResult(registry, runtime.atom<void, unknown>(commands[command])), {
					onFailure: reason,
					onSuccess: () => "done",
				}),
			),
		untilShows: (view: keyof OldPage["views"], words: string) => untilView(view, (shown) => shown === words),
	};
}
