import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { commandRuns } from "@shivaedev/contract/runningCommands.ts";
import type { ShelfServer } from "#test/shelf/server.ts";
import { send } from "#ui/send.ts";

const Told = UiSchema.TaggedEnum({ Deleted: {} });
const Message = UiSchema.TaggedEnum({ Answered: {}, Clicked: {} });

// The page hears that its book is gone before the command has its answer, as over a live connection.
export function deleteBook({ reads, verbs }: Pick<ShelfServer, "reads" | "verbs">) {
	const run = Effect.fnUntraced(function* (name: string) {
		const registry = yield* AtomRegistry.AtomRegistry;
		yield* verbs.loses(name);
		registry.refresh(reads(name));
		yield* Effect.exit(AtomRegistry.getResult(registry, reads(name), { suspendOnWaiting: true }));
	});
	const remove = {
		name: "books.delete",
		run: (name: string) =>
			Effect.acquireUseRelease(
				Effect.sync(commandRuns),
				() => run(name),
				(ends) => Effect.sync(ends),
			),
	};
	function answered() {
		return Message.Answered();
	}
	return Html.component({
		events: Told,
		message: Message,
		model: Schema.Null,
		name: "DeleteBook",
		props: Schema.Struct({ name: Schema.String }),
	}).make({
		init: () => null,
		update: {
			Answered: ($) => $.emit(Told.Deleted()),
			Clicked: ($) => $.run(send(remove, $.props.name).pipe(Command.match({ onFailure: answered, onSuccess: answered }))),
		},
		view: (h) => h.button.on("click", Message.Clicked()).children("Delete"),
	});
}
