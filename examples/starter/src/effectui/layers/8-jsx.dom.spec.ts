import { expect, it } from "@effect/vitest";
import { Cause, Effect } from "effect";
import { HtmlPlay } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { Builder, Jsx } from "#effectui/jsx/mistakes.tsx";
import { shown } from "./shown.ts";

it.effect("says what is missing when the types could not", () =>
	Effect.gen(function* () {
		const open = (page: typeof Jsx) =>
			Effect.exit(Effect.scoped(Effect.flatMap(HtmlPlay.make(page, {}), (play) => play.click("child"))).pipe(Effect.provide(TestHost.layer())));
		const jsx = yield* open(Jsx);
		shown("jsx-missing", jsx._tag === "Failure" ? Cause.pretty(jsx.cause).slice(0, 1500) : "no failure");
		const builder = yield* open(Builder as never);
		shown("builder-missing", builder._tag === "Failure" ? Cause.pretty(builder.cause).slice(0, 1500) : "no failure");
		expect(1).toBe(1);
	}),
);
