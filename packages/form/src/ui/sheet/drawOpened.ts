import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { Details } from "@shivaedev/kit/Details.ts";
import { Facts } from "@shivaedev/kit/Facts.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import { FieldMessage } from "#ui/sheet/FieldMessage.ts";
import type { Opened } from "#ui/sheet/Opened.ts";
import { counted } from "#ui/sheet/spoken.ts";

type H = Html.H<FieldMessage>;

function drawPicks(h: H, columns: Opened["asked"]) {
	return columns.map(({ name, options, path, place }) =>
		Select(h, name, options, { onPick: (picked: number) => FieldMessage.Said({ said: { path, place: picked } }), value: place }).key(path),
	);
}

function drawHeadings(h: H, { headings, told }: Opened) {
	return Select(h, "The headings stand in", headings, {
		onPick: (head: number) => FieldMessage.Said({ said: { head } }),
		value: told.head,
	}).key("head");
}

function drawQuestion(h: H, { name, picks }: Opened["questions"][number]) {
	return Stack(h)
		.key(name)
		.attrs({ "aria-label": name, role: "group" })
		.children(
			h.p(name),
			Row(h).children(
				picks.map(({ answers, words }) =>
					Button(h, words, { variant: "outline" })
						.key(words)
						.on("click", FieldMessage.Said({ said: { answers } })),
				),
			),
			h.p.class("kit-hint").children("Your answer counts for the whole file."),
		);
}

// Safari takes a list without bullets for plain text, unless it has the role.
function drawRepairs(h: H, { repairs, told }: Opened) {
	return h.ul
		.key("repairs")
		.class("kit-stack")
		.attrs({ "aria-label": told.leavesOut ? "Stays out" : "To repair", role: "list" })
		.children(
			repairs.map(({ column, where, words }) =>
				h.li.key(`${column} ${words}`).children(column !== "" && h.b(`${column}: `), words, h.p.class("kit-hint").children(where)),
			),
		);
}

export function needsRepair({ broken, told }: Opened) {
	return broken.length > 0 && !told.leavesOut;
}

// What the file says and asks, in the order in which a person goes through it.
export function drawOpened(h: H, opened: Opened) {
	const { asked, example, isLost, notes, questions, repairs, rows, sheets, told } = opened;
	const filled = sheets.flatMap(({ lines, name }, place) => (lines.length > 0 ? [[place, name] as const] : []));
	return [
		filled.length > 1
			&& Select(h, "Sheet", filled, {
				hint: "Only this sheet comes in.",
				onPick: (sheet: number) => FieldMessage.Said({ said: { sheet } }),
				value: told.sheet,
			}).key("sheet"),
		isLost && drawHeadings(h, opened),
		asked.length > 0 && Stack(h).key("asked").children(drawPicks(h, asked)),
		...questions.map((question) => drawQuestion(h, question)),
		needsRepair(opened)
			&& h.p
				.key("how")
				.children(
					rows.length === 0 ? "Repair these in your file and choose it again." : "Repair these in your file and choose it again, or leave them out.",
				),
		repairs.length > 0 && drawRepairs(h, opened),
		example !== null
			&& Stack(h)
				.key("example")
				.children(h.p(`Line ${example.line} comes in like this:`), Facts(h, example.facts)),
		...notes.map((note) => h.p.class("kit-hint").key(note).children(note)),
	];
}

export function drawLeave(h: H, opened: Opened) {
	const { broken, rows } = opened;
	return (
		needsRepair(opened)
		&& rows.length > 0
		&& Button(h, `Leave ${counted(broken.length)} out`, { variant: "outline" })
			.key("leave")
			.on("click", FieldMessage.Said({ said: { leavesOut: true } }))
	);
}

export function drawColumns(h: H, opened: Opened) {
	return (
		!opened.isLost
		&& Details(h, "Change the columns")
			.key("columns")
			.children(Stack(h).children(drawHeadings(h, opened), drawPicks(h, opened.others)))
	);
}
