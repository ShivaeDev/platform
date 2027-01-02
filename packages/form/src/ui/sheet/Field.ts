import { Equal, Schema } from "effect";
import { Component } from "effect/ui";
import { Html, HtmlCommand, HtmlFiles } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { Notice } from "@shivaedev/kit/Notice.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { areSame } from "#ui/sheet/columnsOf.ts";
import { drawColumns, drawLeave, drawOpened, needsRepair } from "#ui/sheet/drawOpened.ts";
import { FieldEvents, FieldMessage } from "#ui/sheet/FieldMessage.ts";
import { Opened } from "#ui/sheet/Opened.ts";
import { AnyWanted, KeepPicks, ReadAgain, ReadFile, SaveTemplate } from "#ui/sheet/ReadFile.ts";
import { listed, readyWords, spokenLines } from "#ui/sheet/spoken.ts";

const ACCEPT = [".xlsx", ".csv", "text/csv", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];

const Result = Html.ref("SheetResult", "div");
const Choose = Html.ref("SheetChoose", "button");
const toResult = HtmlCommand.focus(Result, () => Component.noop);

// `left` says which lines of the last file the app did not get, and `reading` is the file whose rows are on their way.
const Model = Schema.Struct({ left: Schema.String, opened: Schema.NullOr(Opened), reading: Schema.String, wrong: Schema.String });
const NOTHING: typeof Model.Type = { left: "", opened: null, reading: "", wrong: "" };

// `refused` is what the server says against rows, by their place, and `stops` that somebody tried to save what can't be sent yet.
const Props = Schema.Struct({
	attributes: Schema.Any,
	holds: Schema.Boolean,
	label: Schema.String,
	mayBeLeft: Schema.Boolean,
	refused: Schema.Record(Schema.String, Schema.String),
	saving: Schema.Boolean,
	stops: Schema.Boolean,
	wanted: AnyWanted,
});

function newsOf({ holds, refused, saving, wanted }: typeof Props.Type, previous: typeof Props.Type) {
	if (previous.holds && !holds) {
		return FieldMessage.Sent({ saved: previous.saving });
	}
	if (Object.keys(refused).length > 0 && !Equal.equals(refused, previous.refused)) {
		return FieldMessage.Said({ said: { refused } });
	}
	return saving || areSame(wanted.columns, previous.wanted.columns) ? undefined : FieldMessage.Said({ said: {} });
}

function leftWords({ broken, file }: Opened) {
	return broken.length === 0 ? "" : `Left out of ${file}: ${spokenLines(broken)}. Once they are repaired, bring in only these.`;
}

function saidIn({ left, opened, reading, wrong }: typeof Model.Type, stops: boolean): { readonly tone: "danger" | "info"; readonly words: string } {
	if (opened === null) {
		return { tone: wrong === "" ? "info" : "danger", words: reading === "" ? wrong || left : `Reading ${reading}…` };
	}
	const { isRead, problem } = opened;
	return problem === undefined ? { tone: "info", words: readyWords(opened) } : { tone: isRead || stops ? "danger" : "info", words: `${problem}.` };
}

function chooseWords(opened: Opened | null) {
	if (opened === null) {
		return "Choose a file";
	}
	return needsRepair(opened) ? "Choose the repaired file" : "Choose another file";
}

export const SheetField = Html.component({
	events: FieldEvents,
	message: FieldMessage,
	model: Model,
	name: "SheetField",
	props: Props,
	restore: false,
}).make({
	init: () => NOTHING,
	onPropsChange: newsOf,
	update: {
		Asked: ($) => $.run(SaveTemplate.make({ label: $.props.label, wanted: $.props.wanted })),
		Chosen: ($, { files: [file] }) =>
			file === undefined
				? $.model
				: $.set({ ...NOTHING, reading: file.name })
						.run(ReadFile.make({ file, wanted: $.props.wanted }))
						.emit(FieldEvents.Holds({ value: `${file.name} is still being read` })),
		Dropped: ($) =>
			$.set(NOTHING)
				.run(HtmlCommand.focus(Choose, () => Component.noop))
				.emit(FieldEvents.Holds({ value: undefined })),
		Failed: ($, { words }) =>
			$.set({ ...NOTHING, wrong: words })
				.run(toResult)
				.emit(FieldEvents.Holds({ value: words })),
		Pressed: ($) => $.run(HtmlFiles.pick(({ files }) => FieldMessage.Chosen({ files }), { accept: ACCEPT })),
		Read: ($, { moves, opened }) => {
			if ($.model.reading === "") {
				return $.model;
			}
			const next = $.set({ ...NOTHING, opened }).emit(FieldEvents.Holds({ value: opened.problem ?? opened.rows }));
			return moves ? next.run(toResult) : next;
		},
		Said: ($, { said }) => {
			const { opened, reading } = $.model;
			return opened === null || reading !== ""
				? $.model
				: $.evolve({ reading: () => opened.file })
						.run(ReadAgain.make({ opened, said, wanted: $.props.wanted }))
						.emit(FieldEvents.Holds({ value: `${opened.file} is still being read` }));
		},
		Sent: ($, { saved }) => {
			const { opened } = $.model;
			if (opened === null || !saved) {
				return opened === null ? $.model : NOTHING;
			}
			return $.set({ ...NOTHING, left: leftWords(opened) }).run(KeepPicks.make({ opened, wanted: $.props.wanted }));
		},
	},
	view: (h, model) => {
		const { attributes, mayBeLeft, stops, wanted } = h.props;
		const { opened, wrong } = model;
		const { tone, words } = saidIn(model, stops);
		const columns = wanted.columns.map(({ name }) => name);
		return Stack(h).children(
			words !== ""
				&& Notice(h, words, { tone })
					.key("says")
					.ref(Result)
					.attrs({ "data-wrong": stops ? "true" : undefined, role: "status", tabindex: "-1" }),
			opened !== null && drawOpened(h, opened),
			Row(h)
				.key("presses")
				.children(
					Button(h, chooseWords(opened), { variant: "outline" }).key("choose").ref(Choose).attrs(attributes).on("click", FieldMessage.Pressed()),
					opened === null
						? Button(h, "Download a template", { variant: "ghost" }).key("template").on("click", FieldMessage.Asked())
						: drawLeave(h, opened),
					mayBeLeft
						&& (opened !== null || wrong !== "")
						&& Button(h, "Remove file", { variant: "ghost" }).key("remove").on("click", FieldMessage.Dropped()),
				),
			opened === null
				? h.p
						.key("hint")
						.class("kit-hint")
						.children(`An Excel or CSV file with the ${columns.length === 1 ? "column" : "columns"} ${listed(columns)}.`)
				: drawColumns(h, opened),
		);
	},
});
