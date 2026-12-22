import { relative } from "node:path";
import type { FlakyTest } from "#flakyTests.ts";
import { junitClassname } from "#junitClassname.ts";
import { otherTest } from "#otherTest.ts";
import type { FailedAttempts, Snapshot } from "#snapshot.ts";
import type { File, Files, Task } from "#tasks.ts";

export interface AttemptResult {
	readonly coverage: readonly string[];
	readonly files: Files;
	readonly root: string;
}

function testcases(tasks: readonly Task[], suites: readonly string[] = []): { readonly name: string; readonly task: Task }[] {
	return tasks.flatMap((task) => {
		const names = [...suites, task.name];
		return task.type === "suite" ? testcases(task.tasks, names) : [{ name: names.join(" > "), task }];
	});
}

function hookFailed(task: Task): boolean {
	return task.type === "suite" && ((task.result?.errors ?? []).length > 0 || task.tasks.some(hookFailed));
}

function failureOutsideTests(file: File): "collection failure" | "hook failure" | undefined {
	if (file.tasks.length === 0) {
		return "collection failure";
	}
	return hookFailed(file) ? "hook failure" : undefined;
}

export function failedSelections(files: Files) {
	return files
		.filter((file) => file.result?.state === "fail")
		.map((file) => {
			const failed = testcases(file.tasks).filter(({ task }) => task.result?.state === "fail");
			return { fileId: file.id, ...(failureOutsideTests(file) === undefined ? { testIds: failed.map(({ task }) => task.id) } : {}) };
		});
}

export function refusal(previous: Snapshot, { files, root }: AttemptResult): string | undefined {
	for (const file of files) {
		const before = previous.files.find((item) => item.id === file.id)?.tasks ?? [];
		const other = before.length === 0 ? undefined : otherTest(before, file.tasks);
		if (other !== undefined) {
			return `The rerun of ${relative(root, file.filepath)} did not collect the same tests as the attempt before it: ${other}`;
		}
	}
	return undefined;
}

function recordTests(file: File, root: string, failures: Map<string, FailedAttempts>): FlakyTest[] {
	const path = relative(root, file.filepath);
	const classname = junitClassname(path, file.projectName ?? "");
	return testcases(file.tasks).flatMap(({ name, task }) => {
		const earlier = failures.get(task.id) ?? { durations: [], messages: [] };
		const durations = [...earlier.durations, task.result?.duration ?? 0];
		if (task.result?.state === "fail") {
			const message = (task.result.errors ?? []).map((error) => error.message).join("\n");
			failures.set(task.id, { durations, messages: [...earlier.messages, message] });
			return [];
		}
		const recovered = task.result?.state === "pass" && failures.delete(task.id);
		return recovered ? [{ attempts: durations.length, classname, durations, file: path, messages: earlier.messages, name }] : [];
	});
}

function mergeTask(task: Task, rerun: ReadonlyMap<string, Task>) {
	const tasks = task.type === "suite" ? task.tasks : [];
	for (const child of tasks) {
		mergeTask(child, rerun);
	}
	const again = rerun.get(task.id);
	if (again?.result?.state === "pass" || again?.result?.state === "fail") {
		const duration = (task.result?.duration ?? 0) + (again.result.duration ?? 0);
		Object.assign(task, { logs: again.logs, mode: again.mode, result: { ...again.result, duration } });
	}
	if (task.result !== undefined && tasks.some((child) => child.result?.state === "fail")) {
		task.result.state = "fail";
	}
}

function everyTask(tasks: readonly Task[]): Task[] {
	return tasks.flatMap((task) => [task, ...(task.type === "suite" ? everyTask(task.tasks) : [])]);
}

function mergeFile(file: File, again: File | undefined): File {
	if (again === undefined) {
		return file;
	}
	if (file.tasks.length === 0) {
		return again;
	}
	mergeTask(file, new Map(everyTask([again]).map((task) => [task.id, task])));
	return file;
}

export function mergeAttempt(previous: Snapshot, { coverage, files, root }: AttemptResult) {
	const failures = new Map(previous.failures);
	const flaky = files.flatMap((file) => recordTests(file, root, failures));
	const recoveries = flaky.map(({ classname, name }) => `- Flaky: ${classname} — ${name}`);
	const merged = previous.files.map((file) => {
		const failure = failureOutsideTests(file);
		const result = mergeFile(
			file,
			files.find((item) => item.id === file.id),
		);
		if (failure !== undefined && failureOutsideTests(result) === undefined) {
			recoveries.push(`- Flaky: ${junitClassname(relative(root, file.filepath), file.projectName ?? "")} — ${failure}`);
		}
		return result;
	});
	const snapshot: Snapshot = {
		coverage: [...previous.coverage, ...coverage],
		failures,
		files: previous.files.length === 0 ? files : merged,
		flaky: [...previous.flaky, ...flaky],
	};
	return { recoveries, snapshot };
}
