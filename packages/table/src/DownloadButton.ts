import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html, HtmlFiles } from "effect/ui/html";
import type { ArrangedTable } from "#arrangeTable.ts";

// What the button saves, as it stood when somebody pressed it.
interface Shown {
	readonly group: ((row: object) => string) | undefined;
	readonly table: ArrangedTable<unknown>;
}
const Shown = Schema.declare((given): given is Shown => typeof given === "object");
const Message = UiSchema.TaggedEnum({ Ended: { failed: Schema.Boolean }, Pressed: {} });
const Save = Command.make("table/Download", { args: { name: Schema.String, shown: Shown } }, ({ name, shown: { group, table } }) =>
	Effect.tryPromise(() => import("#fileOf.ts")).pipe(
		Effect.flatMap(({ fileOf }) => fileOf(table, group)),
		Effect.flatMap((bytes) =>
			HtmlFiles.download(
				new File([new Uint8Array(bytes)], `${name}.xlsx`, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
			),
		),
		// Its code may be gone after a release. Without words the button would vanish with the crash.
		Effect.as(Message.Ended({ failed: false })),
		Effect.catchCause((cause) => Effect.as(Effect.logWarning("The table could not be saved", cause), Message.Ended({ failed: true }))),
	),
);

export const DownloadButton = Html.component({
	message: Message,
	model: Schema.Struct({ failed: Schema.Boolean }),
	name: "TableDownload",
	props: Schema.Struct({ name: Schema.String, shown: Schema.Any, words: Schema.String }),
}).make({
	init: () => ({ failed: false }),
	update: {
		Ended: ($, { failed }) => $.set({ failed }),
		Pressed: ($) => $.run(Save.make({ name: $.props.name, shown: $.props.shown() })),
	},
	view: (h, { failed }) =>
		h.span
			.class("table-download")
			.children(
				h.button.class("table-press").attr("type", "button").on("click", Message.Pressed()).children(h.props.words),
				failed && h.p.attr("role", "alert").children("The download didn't load. Check your connection, or load the page again."),
			),
});
