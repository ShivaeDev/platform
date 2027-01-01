#!/usr/bin/env node
import { Config, Effect, Option } from "effect";
import { Flag } from "effect/cli";
import { localSettings } from "@shivaedev/environment/adapters/localSettings.ts";
import { developmentOrigin } from "@shivaedev/environment/developmentOrigin.ts";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";
import { playwright } from "#adapters/playwright.ts";
import { check } from "#check.ts";

defineScript(import.meta, {
	args: {
		against: Flag.String("against").pipe(Flag.optional, Flag.withDescription("Folder of an earlier run to compare the pictures with.")),
		light: Flag.Boolean("light").pipe(Flag.withDefault(false), Flag.withDescription("Look at the light theme instead of the dark one.")),
		pages: Flag.String("page").pipe(Flag.atLeast(0), Flag.withDescription("Page path to photograph; repeat for more pages.")),
		people: Flag.String("as").pipe(Flag.atLeast(0), Flag.withDescription("Email of a seeded person to sign in as; repeat for more people.")),
		size: Flag.String("size").pipe(
			Flag.optional,
			Flag.withDescription("Window such as 1920x700, instead of a phone (390x844) and a computer (1440x900)."),
		),
		text: Flag.String("text").pipe(Flag.atLeast(0), Flag.withDescription("Visible text required on each page; repeat for more checks.")),
		url: Flag.String("url").pipe(Flag.optional, Flag.withDescription("Address of the app, instead of the one that pnpm dev uses.")),
	},
	description: "Pictures of your running app, as a phone and as a computer. Start the app first.",
	run: ({ light, pages, url, ...options }) =>
		Effect.gen(function* () {
			yield* localSettings;
			const password = yield* Config.String("BROWSER_CHECK_PASSWORD").pipe(Config.withDefault("local-demo-password"));
			const origin = yield* developmentOrigin;
			yield* check({
				...options,
				pages: pages.length === 0 ? ["/"] : pages,
				password,
				theme: light ? "light" : "dark",
				url: Option.getOrElse(url, () => origin),
			});
		}).pipe(Effect.provide(playwright)),
});
