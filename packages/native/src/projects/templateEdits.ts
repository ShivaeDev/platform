import { Result } from "effect";
import { SyncFailed } from "#SyncFailed.ts";

export interface TemplateEdit {
	readonly anchor: string;
	readonly count: number;
	readonly replacement: string;
}

export function editTemplate(file: string, text: string, edits: readonly TemplateEdit[], capacitor: string): Result.Result<string, SyncFailed> {
	let edited = text;
	for (const { anchor, count, replacement } of edits) {
		const pieces = edited.split(anchor);
		if (pieces.length - 1 !== count) {
			return Result.fail(
				new SyncFailed({
					message: `The project template of Capacitor ${capacitor} has changed: ${file} holds ${JSON.stringify(anchor.trim())} ${pieces.length - 1} times instead of ${count}, so this version of @shivaedev/native cannot generate projects from it`,
				}),
			);
		}
		edited = pieces.join(replacement);
	}
	return Result.succeed(edited);
}
