import { type Layer, Schema } from "effect";
import { Command } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { send } from "@shivaedev/client/ui/send.ts";
import { TrashIcon } from "@shivaedev/icon/TrashIcon.ts";
import type { Day, Days } from "@shivaedev/identity/day.ts";
import { Ago } from "#Ago.ts";
import { Button } from "#Button.ts";
import { ButtonLink } from "#ButtonLink.ts";
import { Card } from "#Card.ts";
import { Checkbox } from "#Checkbox.ts";
import { Choices } from "#Choices.ts";
import { Combobox } from "#Combobox.ts";
import { CopyButton } from "#CopyButton.ts";
import type * as Calendar from "#calendar/Day.ts";
import { Datestamp } from "#Datestamp.ts";
import { DaysPicker } from "#DaysPicker.ts";
import { Details } from "#Details.ts";
import { Dialog } from "#Dialog.ts";
import { EmptyState } from "#EmptyState.ts";
import { Failure } from "#Failure.ts";
import { Group } from "#Group.ts";
import { IconButton } from "#IconButton.ts";
import { IconLink } from "#IconLink.ts";
import { Input } from "#Input.ts";
import { ListLink } from "#ListLink.ts";
import { ListRow } from "#ListRow.ts";
import { Menu } from "#Menu.ts";
import { Meter } from "#Meter.ts";
import { Popover } from "#Popover.ts";
import { Select } from "#Select.ts";
import { SortableList } from "#SortableList.ts";
import { Switch } from "#Switch.ts";
import { api } from "#test/uses/api.ts";

const parts = { init: () => null, update: () => null };
class Remove extends Command.Service<Remove>()("Remove", {
	args: { id: Schema.String },
	error: Schema.Struct({ message: Schema.String }),
	success: Schema.Int,
}) {}
declare const stored: string;
declare const today: Day;
declare const value: "l" | "s";
declare const asks: { readonly description: string; readonly title: string } | undefined;

export const Wrong = Html.component({ message: Schema.String, model: Schema.Null, name: "Wrong" }).make({
	...parts,
	view: (h) => {
		const runs = Remove.make({ id: "1" });
		return h.main(
			// @ts-expect-error A button says what it does.
			Button(h),
			// @ts-expect-error A button that only shows an icon says what it does.
			IconButton(h, { icon: TrashIcon }),
			// @ts-expect-error It shows an icon.
			IconButton(h, "Delete", {}),
			// @ts-expect-error A link leads somewhere.
			ButtonLink(h, "Map", {}),
			// @ts-expect-error A link that only shows an icon shows one.
			IconLink(h, "Search", { href: "/search" }),
			// @ts-expect-error A row that leads somewhere says where.
			ListLink(h, "Map", {}),
			// @ts-expect-error A box says what it is for.
			Checkbox(h),
			// @ts-expect-error A group says what is chosen.
			Group(h, { hint: "Size" }),
			// @ts-expect-error Every value has its word.
			Choices(h, "Size", [["l", "Large"]], { onPick: () => "", value }),
			// @ts-expect-error Nothing chosen is a choice with words of its own.
			Choices(h, "Size", [["l", "Large"]], { onPick: () => "", value: null }),
			Choices(
				h,
				"Size",
				[
					["l", "Large"],
					["s", "Small"],
				],
				// @ts-expect-error A choice reaches the page or is saved, and never both.
				{ onPick: () => "", runs: () => runs, value },
			),
			// @ts-expect-error A choice arrives somewhere.
			Select(h, "Size", [["l", "Large"]], { value: "l" }),
			// @ts-expect-error A field has a label.
			Input(h, { hint: "On the mug" }),
			// @ts-expect-error A card has a title or nothing.
			Card(h, { description: "What you pay" }),
			// @ts-expect-error There is no such look.
			Button(h, "Save", { variant: "primary" }),
			// @ts-expect-error A question says what happens.
			Button(h, "Delete", { asks: { title: "Delete?" } }),
			// @ts-expect-error A question that may be missing would let the press run at once.
			Button(h, "Delete", { asks, runs }),
			// @ts-expect-error What cannot be taken back asks first, or says that it does not.
			Button(h, "Delete", { runs, variant: "destructive" }),
			// @ts-expect-error So does a row.
			ListRow(h, "Delete", { runs, variant: "destructive" }),
			// @ts-expect-error A row is one button, so nothing in it can be pressed.
			ListRow(h, "Backup", { value: Button(h, "Now") }),
			// @ts-expect-error Only what runs is done.
			Button(h, "Delete", { onDone: "gone" }),
			// @ts-expect-error A command gets its input first.
			Button(h, "Delete", { runs: Remove }),
			// @ts-expect-error A switch runs for what it is to become.
			Switch(h, "Mail", { runs }),
			// @ts-expect-error A dialog has a title.
			Dialog(h, { button: Button(h, "Rename") }, () => []),
			// @ts-expect-error Something opens it.
			Dialog(h, "Rename", {}, () => []),
			// @ts-expect-error A button opens it, or the page draws it.
			Dialog(h, "Lists", { button: Button(h, "Lists"), onClose: "closed" }, () => []),
			// @ts-expect-error A popover opens from a button.
			Popover(h, "Help", { onClose: "closed" }, () => []),
			// @ts-expect-error A menu opens from a button.
			Menu(h, { button: h.div("More") }, []),
			// @ts-expect-error A menu holds controls.
			Menu(h, { button: Button(h, "More") }, [h.p("Rename")]),
			// @ts-expect-error A popover stands beside a button of the page, and a menu is gone once somebody picks.
			Menu(h, { button: Button(h, "More") }, [Popover(h, "Help", { button: Button(h, "Help") }, () => [])]),
			// @ts-expect-error What the page opens, the page closes.
			Dialog(h, "Note", { onClose: "closed" }, (_close, closeAnd) => Button(h, "Pick").on("click", closeAnd("picked"))),
			// @ts-expect-error A link in a menu is a ButtonLink.
			Menu(h, { button: Button(h, "More") }, [h.a.attr("href", "/help").children("Help")]),
			// @ts-expect-error What comes after the answer is `onDone`.
			Button(h, "Delete", { runs }).on("click", "gone"),
			// @ts-expect-error A button that cannot run yet is `disabled`.
			Button(h, "Delete", { runs: value === "s" ? undefined : runs }),
			// @ts-expect-error So it is for a box.
			Switch(h, "Mail", { runs: () => runs }).on("change", "gone"),
			// @ts-expect-error A press runs or opens, and never both.
			Dialog(h, "Note", { button: Button(h, "Delete", { runs }) }, () => []),
			// @ts-expect-error So it is for a menu.
			Menu(h, { button: Button(h, "Delete", { runs }) }, []),
			// @ts-expect-error Nobody would tell the failure.
			Button(h, "Clear", { runs: send(api.queue.clear, {}, { silent: true }) }),
			// @ts-expect-error Of how many?
			Meter(h, "Watched", { value: 7 }),
			// @ts-expect-error A row that is moved has words for who does not see it.
			SortableList(h, "Steps", ["a"], { id: String, onPick: () => "" }, String),
			// @ts-expect-error A new order arrives somewhere.
			SortableList(h, "Steps", ["a"], { id: String, name: String }, String),
			// @ts-expect-error It reaches the page or is saved, and never both.
			SortableList(h, "Steps", ["a"], { id: String, name: String, onPick: () => "", runs: () => runs }, String),
			// @ts-expect-error A row shows something.
			SortableList(h, "Steps", ["a"], { id: String, name: String, onPick: () => "" }),
			// @ts-expect-error What is found arrives somewhere.
			Combobox(h, "Size", [["l", "Large"]], { value: "l" }),
			// @ts-expect-error Every value has its word.
			Combobox(h, "Size", [["l"]], { onPick: () => "", value: "l" }),
			// @ts-expect-error Who gives several values gets several.
			Combobox(h, "Size", [["l", "Large"]], { onPick: (size: "l") => size, value: ["l"] }),
			// @ts-expect-error What is chosen is one of the choices, or was.
			Combobox(h, "Size", [["l", "Large"]], { onPick: () => "", value: "s" }),
			// What the server stored is any string, and is shown as it is where it is no choice any more.
			Combobox(h, "Size", [["l", "Large"]], { onPick: () => "", value: stored }),
			// @ts-expect-error What does it copy?
			CopyButton(h, "Copy", {}),
			// @ts-expect-error Text that nobody checked may be a day in UTC, or none at all.
			Datestamp(h, "2026-12-31"),
			// @ts-expect-error A calendar knows which day it is for the person.
			DaysPicker(h, "When", { onPick: () => "", value: null }),
			// @ts-expect-error Text that nobody checked is no day.
			DaysPicker(h, "When", { onPick: () => "", today: "2026-12-31", value: null }),
			// @ts-expect-error The rows hold the days.
			DaysPicker(h, "When", { onPick: () => "", taken: [{ days: today }], today, value: null }),
			DaysPicker(h, "When", { onPick: () => "", taken: [today], today, value: null }),
			// @ts-expect-error The first press would be saved as one day before somebody has pressed the last.
			DaysPicker(h, "When", { runs: () => save, today, value: null }),
			// @ts-expect-error A section says what it holds.
			Details(h),
			// @ts-expect-error A failure says what went wrong.
			Failure(h, { heading: "Notes" }),
		);
	},
});

const Right = Html.component({ message: Schema.String, model: Schema.Null, name: "Right" }).make({
	...parts,
	view: (h) =>
		h.main(
			Input(h, "Title"),
			Card(h).children("Only a box"),
			Card(h, "Price", { action: Button(h, "Change") }).children("9"),
			Menu(h, { button: Button(h, "More") }, [
				Dialog(h, "Rename", { button: Button(h, "Rename") }, (_close, closeAnd) => Button(h, "Pick").on("click", closeAnd("picked"))),
			]),
			EmptyState(h, "Nothing here"),
			ListRow(h, "Home", { hint: null, icon: false, value: false }),
			ListRow(h, "Backup", { value: Ago(h, new Date(0)).class("wide") }),
			Meter(h, "Watched", { max: 12, value: 7 }),
			Menu(h, { button: Button(h, "More") }, [
				Button(h, "Rename").on("click", "renaming"),
				h.hr,
				[false, Checkbox(h, "Pinned").checked(true).on("change", "pinned")],
			]),
			Dialog(h, "Note", { button: Button(h, "Open") }, (close) => Button(h, "Done").on("click", close)),
			Dialog(h, "Note", { onClose: "closed" }, () => [["a", "b"].map((each) => h.p(each)), false, "text"]),
			ButtonLink(h, "Map", { href: "/map" }),
		),
});
const Runs = Html.component({ message: Schema.String, model: Schema.Null, name: "Runs" }).make({
	...parts,
	view: (h) => {
		const runs = Remove.make({ id: "1" });
		return h.main(
			Dialog(h, "Note", { button: Button(h, "Open") }, (close) => [Button(h, "Delete", { onDone: (left) => (left > 0 ? "more" : close), runs })]),
			Menu(h, { button: Button(h, "More") }, [Button(h, "Delete", { runs })]),
			Popover(h, "Help", { button: IconButton(h, "Help", { icon: TrashIcon }) }, () => [
				false,
				Switch(h, "Mail", { runs: (on) => Remove.make({ id: `${on}` }) }),
			]),
			ListRow(h, "Delete", { asks: false, runs, variant: "destructive" }),
		);
	},
});

// What a control is given decides what the page needs, and none of these needs a service.
expectTypeOf(BrowserHost.mount(Right, {}, document.body)).toEqualTypeOf<Layer.Layer<never>>();
expectTypeOf(BrowserHost.mount(Runs, {}, document.body)).toEqualTypeOf<Layer.Layer<never, never, Remove>>();
expectTypeOf<Calendar.Day>().toEqualTypeOf<Day>();
expectTypeOf<Calendar.Days>().toEqualTypeOf<Days>();
