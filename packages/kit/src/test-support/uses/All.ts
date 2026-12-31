// Every use on one page, for a look in a browser and for the stories.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { List } from "#List.ts";
import { AssistantSetting } from "#test/uses/AssistantSetting.ts";
import { BlockSheet } from "#test/uses/BlockSheet.ts";
import { ChangesetRow } from "#test/uses/ChangesetRow.ts";
import { ChangesetSwitcher } from "#test/uses/ChangesetSwitcher.ts";
import { ClearQueue } from "#test/uses/ClearQueue.ts";
import { Households } from "#test/uses/Households.ts";
import { ImportPlans } from "#test/uses/ImportPlans.ts";
import { LearnInsight } from "#test/uses/LearnInsight.ts";
import { LeaveSpace } from "#test/uses/LeaveSpace.ts";
import { ListProgress } from "#test/uses/ListProgress.ts";
import { ANY, MatchFilters } from "#test/uses/MatchFilters.ts";
import { NewsRow } from "#test/uses/NewsRow.ts";
import { NoFlakyTests } from "#test/uses/NoFlaky.ts";
import { PhoneMenu } from "#test/uses/PhoneMenu.ts";
import { RateItem } from "#test/uses/RateItem.ts";
import { Roster } from "#test/uses/Roster.ts";
import { StopAction } from "#test/uses/StopAction.ts";
import { Corner } from "#test/uses/services.ts";

const Message = UiSchema.TaggedEnum({
	Filtered: { filters: Schema.Any },
	Opened: {},
	Picked: { id: Schema.NullOr(Schema.String) },
	Told: { what: Schema.String },
});
const BLOCK = { id: "b1", title: "Dentist", when: "Monday, 9:00 to 10:00" };
const HOUSEHOLDS = [
	{ id: "h1", members: ["Ada", "Ben"], name: "Home" },
	{ id: "h2", members: ["Ada"], name: "Cabin" },
];
const TARGETS = [
	{ id: "c1", title: "Winter items" },
	{ id: "c2", title: "Boss fights" },
];

export const AllUses = Html.component({
	message: Message,
	model: Schema.Struct({ active: Schema.NullOr(Schema.String), block: Schema.Boolean, filters: Schema.Any, told: Schema.Array(Schema.String) }),
	name: "AllUses",
}).make({
	init: () => ({ active: "c1", block: false, filters: ANY, told: [] }),
	update: {
		Filtered: ($, { filters }) => $.evolve({ filters }),
		Opened: ($) => $.evolve({ block: true }),
		Picked: ($, { id }) => $.evolve({ active: id }),
		Told: ($, { what }) => $.evolve({ block: false, told: [...$.model.told, what] }),
	},
	view: (h, { active, block, filters, told }) => {
		function tells(what: string) {
			return Message.Told({ what });
		}
		return h.div
			.class("uses")
			.children(
				PhoneMenu(h),
				LeaveSpace(h, { id: "s1", members: 2, name: "Us two", onLeft: tells("left") }),
				StopAction(h, { current: "a1", onStop: (id) => Message.Told({ what: `stopped ${id}` }) }),
				NoFlakyTests(h, { on: false, repository: "platform" }),
				ChangesetRow(h, { edits: 3, id: "c1", open: true, title: "Winter items" }),
				ChangesetSwitcher(h, { active, creating: false, onCreate: tells("created"), onPick: (id) => Message.Picked({ id }), targets: TARGETS }),
				Households(h, { households: HOUSEHOLDS }),
				AssistantSetting(h, { allowed: false }),
				List(h, "Notifications").children(
					NewsRow(h, { android: false, news: { detail: "When somebody writes to you", kind: "messages", label: "Messages", sound: "sound" } }),
					NewsRow(h, { android: true, news: { detail: null, kind: "tips", label: "Tips", sound: "off" } }),
				),
				h.button.attr("type", "button").on("click", Message.Opened()).children("Open the block"),
				block && BlockSheet(h, { block: BLOCK, booked: ["Ada at 9:30"], onClose: tells("closed") }),
				MatchFilters(h, { filters, onChange: (next) => Message.Filtered({ filters: next }) }),
				ListProgress(h, { answered: 7, items: 12 }),
				RateItem(h, { itemId: "i1", partner: "Ben", revealed: false, title: "Dune" }),
				ImportPlans(h),
				LearnInsight(h, { cost: 40, insight: 25, label: "Herbs", onLearn: tells("learned") }),
				ClearQueue(h, { asks: true, ended: false }),
				Roster(h, { props: { people: ["Ada", "Ben"] } }),
				h.output.children(told.join(", ")),
				Corner(h, {}),
			);
	},
});
