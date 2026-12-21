import { type FileHandle, open, writeFile } from "node:fs/promises";
import { Context, Data, Deferred, Effect, ErrorReporter, Layer, Schema } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { Answer } from "#test/Answer.ts";
import { Outage } from "#test/Outage.ts";
import { toolHandlers } from "#toolHandlers.ts";

export class ResourceFile extends Context.Service<ResourceFile, string>()("@shivaedev/mcp/test/ResourceFile") {}

export function resourceFile(file: string) {
	return McpServer.middleware<{ provides: ResourceFile }>()((effect) => Effect.provideService(effect, ResourceFile, file));
}

const Tools = Toolkit.make(
	Tool.make("readResource", { dependencies: [ResourceFile], failure: Outage, success: Answer }),
	Tool.make("holdResource", { dependencies: [ResourceFile], failure: Outage, success: Answer }),
	Tool.make("resourceState", { failure: Outage, parameters: Schema.Struct({ released: Schema.Boolean }), success: Answer }),
);

const readResource = Effect.gen(function* () {
	const file = yield* ResourceFile;
	const handle = yield* Effect.acquireRelease(
		Effect.promise(() => open(file)),
		(resource) => Effect.promise(() => resource.close()),
	);
	return { text: yield* Effect.promise(() => handle.readFile("utf8")) };
}).pipe(Effect.scoped);

const holdResource = Effect.fnUntraced(function* (acquired: Deferred.Deferred<FileHandle>, released: Deferred.Deferred<void>) {
	const file = yield* ResourceFile;
	const handle = yield* Effect.acquireRelease(
		Effect.promise(() => open(file)),
		(resource) =>
			Effect.promise(async () => {
				await resource.close();
				await writeFile(`${file}.released`, "resource closed");
			}).pipe(Effect.andThen(Deferred.succeed(released, undefined))),
	);
	yield* Deferred.succeed(acquired, handle);
	return yield* Effect.never;
}, Effect.scoped);

export const resourceTools = Layer.unwrap(
	Effect.gen(function* () {
		const acquired = yield* Deferred.make<FileHandle>();
		const released = yield* Deferred.make<void>();
		const handlers = toolHandlers(Tools, {
			holdResource: () => holdResource(acquired, released),
			readResource: () => readResource,
			resourceState: ({ released: waitForRelease }) =>
				Effect.gen(function* () {
					const handle = yield* Deferred.await(acquired);
					if (waitForRelease) {
						yield* Deferred.await(released);
					}
					return { text: handle.fd === -1 ? "closed" : "open" };
				}),
		});
		return McpServer.toolkit(Tools).pipe(Layer.provide(handlers));
	}),
);

const LedgerTools = Toolkit.make(
	Tool.make("reconcile", { failure: Outage, success: Answer }),
	Tool.make("balance", { failure: Outage, success: Answer }),
);

export const LEDGER_SECRET = "hunter2";

class LedgerOffline extends Data.TaggedError("LedgerOffline")<{ readonly message: string }> {
	override readonly [ErrorReporter.severity] = "Error";
}

// The tool answers from its cache and reports the outage itself, so the cause reaches the error reporters without passing the tool boundary.
const balance = Effect.fail(new LedgerOffline({ message: `postgres://ledger:${LEDGER_SECRET}@db.internal refused the connection` })).pipe(
	Effect.withErrorReporting,
	Effect.orElseSucceed(() => ({ text: "cached balance" })),
);

export const ledgerTools = McpServer.toolkit(LedgerTools).pipe(
	Layer.provide(
		toolHandlers(LedgerTools, {
			balance: () => balance,
			reconcile: () => Effect.die(new Error(`postgres://ledger:${LEDGER_SECRET}@db.internal returned a row the ledger cannot decode`)),
		}),
	),
);
