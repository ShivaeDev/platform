import { Deferred, Effect, Fiber, FileSystem, Option, Path, Predicate, Schema } from "effect";
import { vi } from "vitest";
import { Compiler } from "#compiler/service.ts";
import { headerOf } from "#emit.ts";
import { compilerTimings, TIMINGS_FOLDER } from "#test/compilerTimings.ts";
import { fromSource, typeCheck } from "#test/fixtureProject.ts";
import { listedIn } from "#test/generatedText.ts";
import { exportOf, marksOf, successSchema } from "#test/generatedWire.ts";
import { generateIn } from "#test/generateRun.ts";
import { type HoldPoint, startedHeld } from "#test/heldRuns.ts";
import { fileText, type ProjectEngine, removeFile, replaceInFile, saveFile } from "#test/projectFile.ts";

export const NOTES_CLIENT = "src/generated/modules/notes/notes.ts";

export function generateVerbs(engine: ProjectEngine) {
	return {
		anEarlierRunLeft: (file: string, source: string) => saveFile(engine, file, `${headerOf(source)}\nexport {};\n`),
		cacheIsFromAnOlderGenerator: Effect.fn("BuildStory.cacheIsFromAnOlderGenerator")(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			const file = path.join(engine.root, "node_modules/.cache/@shivaedev/build/run.json");
			const record = yield* fs.readFileString(file);
			yield* fs.writeFileString(file, record.replace(/"generator":"\w+"/u, '"generator":"older"').replaceAll("Schema.Number", "Schema.String"));
		}),
		// What an author sees who changes an input of the notes client: what CI says of the old file, and the file generate writes.
		catchesUpAfter: Effect.fn("BuildStory.catchesUpAfter")(function* (...edits: readonly (readonly [file: string, from: string, to: string])[]) {
			for (const [file, from, to] of edits) {
				yield* replaceInFile(engine, file, from, to);
			}
			const { problems } = yield* generateIn(engine.root, true);
			yield* generateIn(engine.root, false);
			return { problems, text: yield* fileText(engine, NOTES_CLIENT) };
		}),
		compiles: () => typeCheck(engine.root),
		everythingUnder: Effect.fn("BuildStory.everythingUnder")(function* (folder: string) {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			return (yield* fs.readDirectory(path.join(engine.root, folder), { recursive: true })).toSorted();
		}),
		generates: () => generateIn(engine.root, false),
		generatesAndCountsCompilers: Effect.fn("BuildStory.generatesAndCountsCompilers")(function* () {
			const { compilersEnded, folder } = yield* compilerTimings();
			const { files } = yield* Effect.acquireUseRelease(
				Effect.sync(() => vi.stubEnv(TIMINGS_FOLDER, folder)),
				() => Effect.provide(generateIn(engine.root, false), Compiler.layer, { local: true }),
				() => Effect.sync(() => vi.unstubAllEnvs()),
			);
			return { compilers: yield* compilersEnded, files };
		}),
		generatesWithCheck: () => generateIn(engine.root, true),
		heldGenerateContinues: Effect.fn("BuildStory.heldGenerateContinues")(function* (name: string) {
			const held = engine.held.get(name);
			if (held === undefined) {
				return yield* Effect.die(new Error(`${name} is not held`));
			}
			yield* Deferred.succeed(held.release, undefined);
			return yield* Fiber.join(held.fiber);
		}),
		instanceOf: Effect.fn("BuildStory.instanceOf")(function* (file: string, name: string, fields: Readonly<Record<string, unknown>>) {
			const made = yield* exportOf(engine.root, file, name);
			const instance: unknown = Predicate.isFunction(made)
				? Reflect.construct(made, [fields])
				: yield* Effect.die(new Error(`${file} exports no ${name}`));
			return instance;
		}),
		listed: (list: "client/adminScreens" | "client/modules" | "server/modules") => Effect.map(fileText(engine, `src/generated/${list}.ts`), listedIn),
		marksOf: (module: string, operation: string) => marksOf(engine.root, module, operation),
		receives: Effect.fn("BuildStory.receives")(function* (module: string, operation: string, sent: unknown) {
			const codec = Schema.toCodecJson(yield* successSchema(engine.root, module, operation));
			const encoded = yield* Schema.encodeUnknownEffect(codec)(sent).pipe(Effect.option);
			if (Option.isNone(encoded)) {
				return "cannot be encoded";
			}
			const received: unknown = yield* Schema.decodeUnknownEffect(codec)(JSON.parse(JSON.stringify(encoded.value)));
			return received;
		}),
		renames: Effect.fn("BuildStory.renames")(function* (from: string, to: string) {
			yield* saveFile(engine, to, yield* fileText(engine, from));
			yield* removeFile(engine, from);
		}),
		runsFromSource: (...args: readonly string[]) => fromSource(engine.root, args),
		startsGeneratingHeld: Effect.fn("BuildStory.startsGeneratingHeld")(function* (name: string, point: HoldPoint) {
			engine.held.set(name, yield* startedHeld(name, engine.root, point, generateIn(engine.root, false)));
		}),
		upToDate: () =>
			Effect.map(generateIn(engine.root, true), ({ problems }) =>
				problems.length === 0 ? "every generated file is up to date" : problems.join("\n"),
			),
	};
}
