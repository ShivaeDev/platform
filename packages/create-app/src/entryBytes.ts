import { Effect } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { CreateAppError } from "#CreateAppError.ts";
import type { Template } from "#template.ts";

export const entryBytes = Effect.fn("CreateApp.entryBytes")(function* (entry: Template[number]) {
	return yield* Effect.fromResult(Base64.decode(entry.content)).pipe(
		Effect.mapError((cause) => new CreateAppError({ message: `Failed to render template file ${entry.path}` }, { cause })),
	);
});
