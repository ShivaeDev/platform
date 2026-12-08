import { type FileHandle, open } from "node:fs/promises";
import { Deferred, Effect, Layer, Queue, Ref, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { Identity, SessionUser, SessionUserSchema } from "@shivaedev/identity/identity.ts";
import { Answer } from "#test/Answer.ts";
import { Outage } from "#test/Outage.ts";
import { toolHandlers } from "#toolHandlers.ts";

const Caller = Schema.Struct({ identity: Schema.String, user: SessionUserSchema });
export const CallerAnswer = Schema.Struct({ after: Caller, before: Caller });
const Tools = Toolkit.make(
	Tool.make("whoami", { dependencies: [Identity], failure: Outage, success: Answer }),
	Tool.make("caller", { dependencies: [Identity, SessionUser], failure: Outage, success: CallerAnswer }),
	Tool.make("readResource", { failure: Outage, parameters: Schema.Struct({ wait: Schema.Boolean }), success: Answer }),
	Tool.make("firstOnly", { failure: Outage, success: Answer }),
);
const OtherTools = Toolkit.make(Tool.make("secondOnly", { failure: Outage, success: Answer }));

const caller = Effect.gen(function* () {
	return { identity: (yield* Identity).id, user: yield* SessionUser };
});

export const requestTools = Effect.fnUntraced(function* (file: string) {
	const entered = yield* Queue.unbounded<string>();
	const resume = yield* Deferred.make<void>();
	const acquired = yield* Deferred.make<FileHandle>();
	const released = yield* Deferred.make<void>();
	const builds = yield* Ref.make(0);
	const tools = McpServer.toolkit(Tools).pipe(
		Layer.provide(Layer.effectDiscard(Ref.update(builds, (count) => count + 1))),
		Layer.provide(
			toolHandlers(Tools, {
				caller: () =>
					Effect.gen(function* () {
						const before = yield* caller;
						yield* Queue.offer(entered, before.identity);
						yield* Deferred.await(resume);
						return { after: yield* caller, before };
					}),
				firstOnly: () => Effect.succeed({ text: "first server" }),
				readResource: ({ wait }) =>
					Effect.gen(function* () {
						const handle = yield* Effect.acquireRelease(
							Effect.promise(() => open(file)),
							(resource) => Effect.promise(() => resource.close()).pipe(Effect.andThen(Deferred.succeed(released, undefined))),
						);
						if (wait) {
							yield* Deferred.succeed(acquired, handle);
							yield* Effect.never;
						}
						return { text: yield* Effect.promise(() => handle.readFile("utf8")) };
					}).pipe(Effect.scoped),
				whoami: () => Effect.map(Identity, ({ id }) => ({ text: id })),
			}),
		),
	);
	const otherTools = McpServer.toolkit(OtherTools).pipe(
		Layer.provide(toolHandlers(OtherTools, { secondOnly: () => Effect.succeed({ text: "second server" }) })),
	);
	return { acquired, builds, entered, otherTools, released, resume, tools };
});
