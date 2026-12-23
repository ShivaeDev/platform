import { Effect, FileSystem, Option, Path, Ref, Semaphore } from "effect";
import { readIfPresent } from "#files.ts";
import { generate } from "#generate.ts";
import { generatedFolder, mayDecide, projectFolder } from "#project.ts";
import type { GenerateReport } from "#report.ts";

export interface GenerateRound {
	readonly awaitsFile: boolean;
	readonly changed: readonly string[];
	readonly inputs: readonly string[];
	readonly outputs: readonly string[];
	// The generator's message when it refused a module; the refused module's file is left as it was.
	readonly refusal: Option.Option<string>;
}

// What the rounds since the last question rewrote, and whether the newest one refused a module.
export type SettledRounds = Pick<GenerateRound, "changed" | "refusal">;

const roundOf = Effect.fn("Build.roundOf")(function* (root: string, report: GenerateReport, refusal: Option.Option<string>) {
	const path = yield* Path.Path;
	const files = [...report.modules, ...report.lists];
	const round: GenerateRound = {
		awaitsFile: report.awaitsFile,
		changed: files.filter(({ status }) => status === "written" || status === "removed").map(({ output }) => path.join(root, output)),
		inputs: report.inputs,
		outputs: files.map(({ output }) => path.join(root, output)),
		refusal,
	};
	return round;
});

export const generateRound = Effect.fn("Build.generateRound")(function* (directory: string) {
	const root = yield* projectFolder(directory);
	return yield* generate(root, { check: false }).pipe(
		Effect.flatMap((report) => roundOf(root, report, Option.none())),
		Effect.catchTag("GenerateFailed", (failed) => roundOf(root, failed.report, Option.some(failed.problems.join("\n")))),
	);
});

const IMPORTABLE = /\.(?:[cm]?[jt]sx?|json)$/u;

// A dev server's generator: one run at a time, and a changed file starts a run only when the last run read it or it is a file
// under src that no run has seen yet and that may hold a module, a registration or a client module, or be the one a module
// awaits. An editor's draft is none of these: a run it started could read the file the draft becomes, and the browser would
// reload in the draft's name. Vite watches only its root, so a dev server whose root lies inside the project adds src to its
// watcher before the first run.
export const watchedGeneration = Effect.fn("Build.watchedGeneration")(function* (directory: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = yield* projectFolder(directory);
	const sources = `${path.join(root, "src")}${path.sep}`;
	const generated = yield* generatedFolder(root);
	const last = yield* Ref.make({ awaitsFile: false, inputs: new Set<string>() });
	const unseen = yield* Ref.make<SettledRounds>({ changed: [], refusal: Option.none() });
	const serial = yield* Semaphore.make(1);
	const run = serial.withPermits(1)(
		Effect.tap(generateRound(root), (round) =>
			Effect.andThen(
				Ref.set(last, { awaitsFile: round.awaitsFile, inputs: new Set(round.inputs) }),
				Ref.update(unseen, (before) => ({ changed: [...before.changed, ...round.changed], refusal: round.refusal })),
			),
		),
	);
	const settled = serial.withPermits(1)(Ref.getAndUpdate(unseen, ({ refusal }) => ({ changed: [], refusal })));
	const mayAdd = Effect.fn("Build.mayAdd")(function* (file: string) {
		if (!file.startsWith(sources) || file.startsWith(generated)) {
			return false;
		}
		if ((yield* Ref.get(last)).awaitsFile) {
			return IMPORTABLE.test(file);
		}
		if (!(file.endsWith(".ts") || file.endsWith(".tsx"))) {
			return false;
		}
		return Option.exists(yield* readIfPresent(file), (text) => mayDecide(path.relative(root, file), text));
	});
	const changed = Effect.fn("Build.changed")(function* (file: string) {
		const real = yield* fs.realPath(file).pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed(file)));
		const known = (yield* Ref.get(last)).inputs.has(real);
		return known || (yield* mayAdd(real)) ? Option.some(yield* run) : Option.none<GenerateRound>();
	});
	return { changed, run, settled, sources: path.join(root, "src") };
});

export type WatchedGeneration = Effect.Success<ReturnType<typeof watchedGeneration>>;
