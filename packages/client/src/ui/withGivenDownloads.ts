import { Context, Effect, Layer } from "effect";
import { Component } from "effect/ui";
import { HtmlFiles } from "effect/ui/html";
import type { shownApp } from "#ui/shownApp.ts";

// The browser's own files win over those of everything around the page, so what an installed app does with a download is given inside of it.
export const withGivenDownloads = Effect.fnUntraced(function* (App: ReturnType<typeof shownApp>["App"]) {
	const given = Context.getOrUndefined(yield* Effect.context<never>(), HtmlFiles.Files);
	return given === undefined
		? App
		: Component.provide(
				App,
				Layer.effect(
					HtmlFiles.Files,
					Effect.map(HtmlFiles.Files, (files) => ({ ...files, download: given.download })),
				),
			);
});
