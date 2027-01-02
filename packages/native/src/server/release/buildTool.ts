import { Effect, Redacted } from "effect";
import { type CommandOptions, runCommand } from "@shivaedev/command/runCommand.ts";
import { privateKeyBlocks } from "@shivaedev/errors/privateKeyBlocks.ts";
import { isSensitiveKey, REDACTED, redactText } from "@shivaedev/errors/sensitive.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";

const LAST_LINES = 60;

interface ToolOptions extends Pick<CommandOptions, "cwd" | "env" | "input"> {
	readonly secrets?: readonly Redacted.Redacted[];
}

function withoutSecrets(text: string, secrets: readonly Redacted.Redacted[]): string {
	const known = secrets.map((secret) => Redacted.value(secret)).filter((secret) => secret !== "");
	const unknown = known.reduce((rest, secret) => rest.replaceAll(secret, REDACTED), text);
	return privateKeyBlocks(unknown).reduceRight((rest, [start, end]) => `${rest.slice(0, start)}${REDACTED}${rest.slice(end)}`, unknown);
}

// The end of what a tool printed, without secrets. Those that span lines go first, because the cut may take away the line by which a key
// is known. The rest goes line by line: redactText takes a web address to run to the end of its text, which would hide the cause below it.
export function printed(text: string, secrets: readonly Redacted.Redacted[] = []): string {
	return withoutSecrets(text, secrets)
		.trim()
		.split("\n")
		.slice(-LAST_LINES)
		.map((line) => redactText(line, isSensitiveKey, Number.POSITIVE_INFINITY))
		.join("\n");
}

// Runs a tool of the phone's system and answers with what it printed, or fails with the end of it.
export const buildTool = Effect.fn("Native.buildTool")(function* (
	step: string,
	command: string,
	args: readonly string[],
	{ secrets, ...options }: ToolOptions = {},
) {
	const { exitCode, stderr, stdout } = yield* runCommand(command, args, { ...options, extendEnv: true, forceKillAfter: "10 seconds" }).pipe(
		Effect.catchReason(
			"PlatformError",
			"NotFound",
			() => new ReleaseFailed({ message: `${step} failed: ${command} is not installed`, notInstalled: command }),
		),
	);
	if (exitCode !== 0) {
		const output = [stdout, stderr].map((text) => printed(text, secrets)).filter((text) => text !== "");
		return yield* new ReleaseFailed({ message: [`${step} failed:`, ...output].join("\n") });
	}
	return { stderr, stdout };
});
