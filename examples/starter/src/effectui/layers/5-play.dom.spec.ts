import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { TestClock } from "effect/testing";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { HtmlLocator, HtmlPlay, ssr } from "effect/ui/html/testing";
import { ToastProvider } from "effect/ui/kit";
import { Locator, Story, TestHost } from "effect/ui/testing";
import { CreateMessage } from "#effectui/NotesPage.ts";
import { add, CreateNote, NoteCreate, title } from "./parts.ts";
import { shown } from "./shown.ts";

// The server answers after 300 ms of test time.
const Slow = CreateNote.toLayer(
	Effect.succeed((note: { readonly title: string }) => Effect.as(Effect.sleep("300 millis"), CreateMessage.SucceededCreateNote(note))),
);
const Create = NoteCreate.pipe(Component.provide(Slow));
const Page = Html.component({ message: Schema.Never, model: Schema.Null, name: "Page" }).make({
	init: () => null,
	update: ($) => $.model,
	view: (h) => ToastProvider(h, { view: (toasts) => h.div(Create(h, {}), toasts.viewport(h.div)) }),
});

const session = (flush: TestHost.Flush) =>
	Effect.gen(function* () {
		const play = yield* HtmlPlay.make(Page, {});
		yield* play.type(title, "Buy milk");
		yield* play.click(add);
		yield* play.expect(HtmlLocator.role("button", { name: "Adding…" })).toBeDisabled();
		yield* TestClock.adjust("299 millis");
		yield* play.type(title, "Buy bread");
		yield* TestClock.adjust("1 millis");
		yield* play.expect(title).toHaveValue("Buy bread");
		yield* play.expect(Locator.text("Added Buy milk")).toExist();
		return play.root.log();
	}).pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush })));

it.effect("what I type while a note saves stays", () =>
	Effect.gen(function* () {
		const log = yield* session("queued");
		shown("play-timeline", TestHost.formatTimeline(log));
		const same = TestHost.formatTimeline(log).replace(/#\d+/g, "#");
		for (const flush of ["first", "last", { seed: 1 }, { seed: 2 }] as const) {
			expect(TestHost.formatTimeline(yield* session(flush)).replace(/#\d+/g, "#")).toBe(same);
		}
		const replay = Story.fromLog(NoteCreate, log);
		expect(replay.divergence).toBeUndefined();
		shown("play-replay", { model: replay.model, divergence: replay.divergence ?? "none", log: log.length });
	}),
);

it.effect("shows a failure", () =>
	Effect.gen(function* () {
		const play = yield* HtmlPlay.make(Page, {});
		const failed = yield* Effect.exit(play.expect(HtmlLocator.role("button", { name: "Save" })).toExist());
		shown(
			"play-missing",
			failed._tag === "Failure"
				? String(failed.cause.reasons.map((reason) => ("error" in reason ? reason.error : "defect" in reason ? reason.defect : reason)))
				: "ok",
		);
	}).pipe(Effect.scoped, Effect.provide(TestHost.layer())),
);

it.effect("hydrates what the server rendered", () =>
	Effect.gen(function* () {
		const result = yield* ssr(Page, {});
		shown("ssr", { adopted: result.adopted, html: result.html });
		expect(result.html).toContain("Add note");
	}).pipe(Effect.provide(TestHost.layer())),
);
