import { parseArgs } from "node:util";
import { Result } from "effect";
import { OPTIONS } from "#cli/misplaced.ts";
import { messageOf } from "#messageOf.ts";

export function commandLine(args: readonly string[]) {
	return Result.try({
		catch: messageOf,
		try: () => parseArgs({ allowPositionals: true, args: [...args], options: OPTIONS, strict: true }),
	});
}
