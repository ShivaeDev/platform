import { Context, Effect, Schema } from "effect";
import { Tool, Toolkit } from "effect/ai";
import { defineService } from "#defineService.ts";

class Declared extends Context.Service<Declared, { readonly value: string }>()("@shivaedev/service/invalid/Declared") {}
class Unrelated extends Context.Service<Unrelated, object>()("@shivaedev/service/invalid/Unrelated") {}

const Reader = defineService({
	id: "@shivaedev/service/invalid/Reader",
	initialize: Effect.void,
	methods: () => ({
		read: Effect.fn("Reader.read")(function* () {
			return (yield* Declared).value;
		}),
	}),
	requires: [Declared],
});

const toolkit = Toolkit.make(Tool.make("read", { dependencies: [Unrelated], success: Schema.String }));

toolkit.toLayer({ read: () => Effect.flatMap(Effect.service(Reader), (reader) => reader.read()).pipe(Effect.provide(Reader.layer)) });
