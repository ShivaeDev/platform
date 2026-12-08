import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Effect } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";

export interface TrimCheck {
	memoryBytes: number;
	timeSeconds: number;
}

export const runTrimShell = Effect.fn("DeployStory.runTrimShell")(function* (command: string, checks: TrimCheck[]) {
	const directory = yield* Effect.acquireRelease(
		Effect.sync(() => mkdtempSync(join(tmpdir(), "postgres-trim-"))),
		(created) => Effect.sync(() => rmSync(created, { force: true, recursive: true })),
	);
	function script(name: string, body: string) {
		const path = join(directory, name);
		writeFileSync(path, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
		return path;
	}
	writeFileSync(join(directory, "step"), "0");
	writeFileSync(join(directory, "memory"), checks.map(({ memoryBytes }) => memoryBytes).join("\n"));
	writeFileSync(join(directory, "times"), checks.map(({ timeSeconds }) => timeSeconds).join("\n"));
	writeFileSync(join(directory, "calls"), "");
	mkdirSync(join(directory, "pgdata"));
	writeFileSync(join(directory, "pgdata", "table with spaces"), "data");
	writeFileSync(join(directory, "pgdata", "index"), "data");
	yield* commandOutput("mkfifo", [join(directory, "done")]);
	script(
		"sleep",
		`step=$(( $(/bin/cat "$TRIM_DIRECTORY/step") + 1 )); echo "$step" > "$TRIM_DIRECTORY/step"
if [ "$step" -gt ${checks.length} ]; then echo done > "$TRIM_DIRECTORY/done"; exit 1; fi
echo "$1" >> "$TRIM_DIRECTORY/intervals"`,
	);
	script("date", 'sed -n "$(/bin/cat "$TRIM_DIRECTORY/step")p" "$TRIM_DIRECTORY/times"');
	script(
		"cat",
		'if [ "$1" = /sys/fs/cgroup/memory.current ]; then sed -n "$(/bin/cat "$TRIM_DIRECTORY/step")p" "$TRIM_DIRECTORY/memory"; else exec /bin/cat "$@"; fi',
	);
	script("dd", 'printf "%s:%s\\n" "$(/bin/cat "$TRIM_DIRECTORY/step")" "$*" >> "$TRIM_DIRECTORY/calls"');
	const tini = script("tini", 'printf "%s\\n" "$@" > "$TRIM_DIRECTORY/startup"; read -r result < "$TRIM_DIRECTORY/done"');
	yield* commandOutput("/bin/sh", ["-c", command.replace('"/usr/bin/tini"', `"${tini}"`)], {
		env: {
			"PATH": `${directory}:/usr/bin:/bin`,
			"PGDATA": join(directory, "pgdata"),
			"TRIM_DIRECTORY": directory,
		},
	}).pipe(Effect.timeout("5 seconds"));
	return {
		calls: readFileSync(join(directory, "calls"), "utf8").replaceAll(`${directory}/pgdata/`, "").trim().split("\n").filter(Boolean).sort(),
		intervals: readFileSync(join(directory, "intervals"), "utf8").trim().split("\n").map(Number),
		startup: readFileSync(join(directory, "startup"), "utf8").trim().split("\n"),
	};
}, Effect.scoped);
