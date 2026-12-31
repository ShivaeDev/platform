import { appendFile, open } from "node:fs/promises";
import { Context, Data, Effect, ErrorReporter, Layer, Schema, Stream, SubscriptionRef } from "effect";
import { McpServer, Tool, Toolkit } from "effect/ai";
import { mcpTools } from "#mcpTools.ts";
import { Answer } from "#test/Answer.ts";
import { Outage } from "#test/Outage.ts";

export class SharedFile extends Context.Service<SharedFile, string>()("@shivaedev/mcp/test/SharedFile") {
	// What a tool uses comes from the MCP middleware, as an application's own stdio identity does.
	static readonly at = (file: string) =>
		McpServer.middleware<{ provides: SharedFile }>()((effect) => Effect.provideService(effect, SharedFile, file)).layer;
}

const Tools = Toolkit.make(
	Tool.make("readFile", { failure: Outage, success: Answer }),
	Tool.make("holdFile", { failure: Outage, success: Answer }),
	Tool.make("journal", { failure: Outage, parameters: Schema.Struct({ entries: Schema.Number }), success: Answer }),
	Tool.make("balance", { failure: Outage, success: Answer }),
	Tool.make("reconcile", { failure: Outage, success: Answer }),
);

const LEDGER = "postgres://ledger:hunter2@db.internal";

class LedgerOffline extends Data.TaggedError("LedgerOffline")<{ readonly message: string }> {
	override readonly [ErrorReporter.severity] = "Error";
}

// The tool answers from its cache and reports the outage itself, so the cause reaches the error reporters without passing the tool boundary.
const balance = Effect.fail(new LedgerOffline({ message: `${LEDGER} refused the connection` })).pipe(
	Effect.withErrorReporting,
	Effect.orElseSucceed(() => ({ text: "cached balance" })),
);

const openFile = Effect.fnUntraced(function* (note: (entry: string) => Effect.Effect<void>) {
	const file = yield* SharedFile;
	const handle = yield* Effect.acquireRelease(
		Effect.promise(() => open(file)),
		(opened) => Effect.promise(() => opened.close()).pipe(Effect.andThen(note("closed"))),
	);
	yield* note("opened");
	return handle;
});

const openJournal = Effect.fnUntraced(function* (file: string) {
	const journal = yield* SubscriptionRef.make<readonly string[]>([]);
	return {
		note: (entry: string) =>
			Effect.promise(() => appendFile(file, `${entry}\n`)).pipe(Effect.andThen(SubscriptionRef.update(journal, (entries) => [...entries, entry]))),
		untilWritten: (entries: number) =>
			SubscriptionRef.changes(journal).pipe(
				Stream.filter((held) => held.length >= entries),
				Stream.runHead,
				Effect.flatMap(Effect.fromOption),
			),
	};
});

const readFile = openFile(() => Effect.void).pipe(
	Effect.flatMap((handle) => Effect.promise(() => handle.readFile("utf8"))),
	Effect.map((text) => ({ text })),
	Effect.scoped,
);

const tools = Effect.fnUntraced(function* (journalFile: string) {
	const { note, untilWritten } = yield* openJournal(journalFile);
	return mcpTools(Tools, {
		balance: () => balance,
		holdFile: () => openFile(note).pipe(Effect.andThen(Effect.never), Effect.scoped),
		journal: ({ entries }) => Effect.map(untilWritten(entries), (written) => ({ text: written.join(", ") })),
		readFile: () => readFile,
		reconcile: () => Effect.die(new Error(`${LEDGER} returned a row the ledger cannot decode`)),
	});
});

export function programTools(journalFile: string) {
	return Layer.unwrap(tools(journalFile));
}
