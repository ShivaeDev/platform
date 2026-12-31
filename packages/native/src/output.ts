import { Effect, Path } from "effect";
import { applyPlan, planFiles, refuseLinks } from "#filePlan.ts";
import { type GeneratedFolder, type ProjectRecord, RECORD_FILE, writeRecord } from "#projects/record.ts";

interface GeneratedOutput {
	readonly files: ReadonlyMap<string, Uint8Array>;
	readonly folder: GeneratedFolder;
	readonly record: ProjectRecord;
}

export const planOutput = Effect.fn("Native.planOutput")(function* (root: string, output: GeneratedOutput) {
	const path = yield* Path.Path;
	yield* refuseLinks(root, [path.join(output.folder, RECORD_FILE)]);
	return { ...output, plan: yield* planFiles(root, output.folder, output.files, output.record.files) };
});

// Recorded first and with what is about to be removed, so a run that stops halfway is continued by the next one.
export const writeOutput = Effect.fn("Native.writeOutput")(function* (
	root: string,
	{ files, folder, plan, record }: Effect.Success<ReturnType<typeof planOutput>>,
) {
	yield* writeRecord(root, folder, { files: [...new Set([...files.keys(), ...record.files])] });
	yield* applyPlan(plan);
	yield* writeRecord(root, folder, { files: [...files.keys()] });
});
