import { Effect, Layer, Schema } from "effect";
import { McpSchema, McpServer, Tool, Toolkit } from "effect/ai";
import { Identity } from "@shivaedev/identity/identity.ts";

const ConfirmTools = Toolkit.make(
	Tool.make("deleteNote", {
		dependencies: [Identity, McpSchema.McpRequestContext],
		failure: McpSchema.InputRequired,
		parameters: Schema.Struct({ note: Schema.String }),
		success: Schema.String,
	}),
);

function askToDelete(note: string) {
	const confirm = {
		method: "elicitation/create",
		params: { message: `Delete ${note}?`, requestedSchema: { properties: {}, type: "object" } },
	} as const;
	return new McpSchema.InputRequired({ inputRequests: { confirm }, requestState: note });
}

// The first call asks the client to confirm and parks the note in requestState; the continuation acts as whoever sends it.
const deleteNote = Effect.fnUntraced(function* ({ note }: { readonly note: string }) {
	const { inputResponses, requestState } = yield* McpSchema.McpRequestContext;
	const { id } = yield* Identity;
	if (requestState === undefined || inputResponses?.confirm?.action !== "accept") {
		return yield* Effect.fail(askToDelete(note));
	}
	return `${id} deleted ${requestState}`;
});

export const confirmTools = McpServer.toolkit(ConfirmTools).pipe(Layer.provide(ConfirmTools.toLayer({ deleteNote })));
