#!/usr/bin/env node
import { Config, Effect, Option } from "effect";
import { Flag } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { playwright } from "#adapters/playwright.ts";
import { check } from "#check.ts";

defineScript(import.meta, {
	args: {
		pages: Flag.String("page").pipe(Flag.atLeast(0), Flag.withDescription("Page path to open and screenshot; repeat for more pages.")),
		text: Flag.String("text").pipe(Flag.atLeast(0), Flag.withDescription("Visible text required on each page; repeat for more checks.")),
		url: Flag.String("url").pipe(Flag.withDefault("http://127.0.0.1:5173")),
	},
	description: "Opt-in local screenshots and smoke checks. Start your app first.",
	run: ({ url, pages, text }) =>
		Effect.gen(function* () {
			const email = yield* Config.String("BROWSER_CHECK_EMAIL").pipe(Config.option);
			const credentials = Option.isSome(email) ? { email: email.value, password: yield* Config.String("BROWSER_CHECK_PASSWORD") } : undefined;
			yield* check({ pages: pages.length === 0 ? ["/"] : pages, text, url, ...(credentials === undefined ? {} : { credentials }) });
		}).pipe(Effect.provide(playwright)),
});
