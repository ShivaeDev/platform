// Every use on one page, for a look in a browser and for the stories.
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { NoticeCorner } from "@shivaedev/client/ui/noticeCorner.ts";
import { List } from "#List.ts";
import { AssistantSetting } from "#test/uses/AssistantSetting.ts";
import { BlockSheet } from "#test/uses/BlockSheet.ts";
import { ChangesetRow } from "#test/uses/ChangesetRow.ts";
import { ChangesetSwitcher } from "#test/uses/ChangesetSwitcher.ts";
import { ClearQueue } from "#test/uses/ClearQueue.ts";
import { ConnectedApps } from "#test/uses/ConnectedApps.ts";
import { DescriptorOrder } from "#test/uses/DescriptorOrder.ts";
import { EatingOrder } from "#test/uses/EatingOrder.ts";
import { ErrorReport } from "#test/uses/ErrorReport.ts";
import { Households } from "#test/uses/Households.ts";
import { ImportPlans } from "#test/uses/ImportPlans.ts";
import { ItemReference } from "#test/uses/ItemReference.ts";
import { LearnInsight } from "#test/uses/LearnInsight.ts";
import { LeaveSpace } from "#test/uses/LeaveSpace.ts";
import { ListProgress } from "#test/uses/ListProgress.ts";
import { ANY, MatchFilters } from "#test/uses/MatchFilters.ts";
import { NewsRow } from "#test/uses/NewsRow.ts";
import { NoFlakyTests } from "#test/uses/NoFlaky.ts";
import { PhoneMenu } from "#test/uses/PhoneMenu.ts";
import { QueueOrder } from "#test/uses/QueueOrder.ts";
import { RateItem } from "#test/uses/RateItem.ts";
import { Roster } from "#test/uses/Roster.ts";
import { Sources } from "#test/uses/Sources.ts";
import { SpeakToAssistant } from "#test/uses/SpeakToAssistant.ts";
import { StepRows } from "#test/uses/StepRows.ts";
import { StopAction } from "#test/uses/StopAction.ts";
import { TimeZone } from "#test/uses/TimeZone.ts";

const Message = UiSchema.TaggedEnum({
	Ate: { eaten: Schema.Array(Schema.String), saved: Schema.Array(Schema.String) },
	Filtered: { filters: Schema.Any },
	Opened: {},
	Picked: { id: Schema.NullOr(Schema.String) },
	Referred: { slug: Schema.NullOr(Schema.String) },
	Sorted: { order: Schema.Array(Schema.String) },
	Sourced: { slugs: Schema.Array(Schema.String) },
	Stepped: { steps: Schema.Array(Schema.String) },
	Told: { what: Schema.String },
});
const BLOCK = { id: "b1", title: "Dentist", when: "Monday, 9:00 to 10:00" };
const APPS = [
	{ freshAt: new Date(-12 * 60_000), headline: "81.2 kg", name: "Withings" },
	{ freshAt: null, headline: "", name: "Whoop" },
];
const HOUSEHOLDS = [
	{ id: "h1", members: ["Ada", "Ben"], name: "Home" },
	{ id: "h2", members: ["Ada"], name: "Cabin" },
];
const TARGETS = [
	{ id: "c1", title: "Winter items" },
	{ id: "c2", title: "Boss fights" },
];
const REGIONS = [
	{ caption: "Where it starts", edited: false, slug: "meadow", title: "Meadow" },
	{ caption: "Cold and high", edited: true, slug: "ridge", title: "Ridge" },
	{ caption: "By the sea", edited: false, slug: "coast", title: "Coast" },
];
const QUEUE: Record<string, string> = { q1: "Pick herbs", q2: "Smelt ore", q3: "Bake bread" };
const STEPS: Record<string, { readonly label: string; readonly steps: readonly [string, ...string[]] }> = {
	s1: { label: "Chop wood", steps: ["s1", "s2"] },
	s3: { label: "Light a fire", steps: ["s3"] },
	s4: { label: "Cook fish", steps: ["s4"] },
};
const ITEMS = Array.from({ length: 1200 }, (_, at) => ({ slug: `item-${at}`, title: `Item ${at}` }));

export const AllUses = Html.component({
	message: Message,
	model: Schema.Struct({
		active: Schema.NullOr(Schema.String),
		block: Schema.Boolean,
		eaten: Schema.Array(Schema.String),
		filters: Schema.Any,
		item: Schema.NullOr(Schema.String),
		queue: Schema.Array(Schema.String),
		saved: Schema.Array(Schema.String),
		sources: Schema.Array(Schema.String),
		steps: Schema.Array(Schema.String),
		told: Schema.Array(Schema.String),
	}),
	name: "AllUses",
}).make({
	init: () => ({
		active: "c1",
		block: false,
		eaten: ["Bread", "Soup"],
		filters: ANY,
		item: "gone",
		queue: ["q1", "q2", "q3"],
		saved: ["Feast"],
		sources: ["item-3", "lost"],
		steps: ["s1", "s2", "s3", "s4"],
		told: [],
	}),
	update: {
		Ate: ($, { eaten, saved }) => $.evolve({ eaten, saved }),
		Filtered: ($, { filters }) => $.evolve({ filters }),
		Opened: ($) => $.evolve({ block: true }),
		Picked: ($, { id }) => $.evolve({ active: id }),
		Referred: ($, { slug }) => $.evolve({ item: slug }),
		Sorted: ($, { order }) => $.evolve({ queue: order }),
		Sourced: ($, { slugs }) => $.evolve({ sources: slugs }),
		Stepped: ($, { steps }) => $.evolve({ steps }),
		Told: ($, { what }) => $.evolve({ block: false, told: [...$.model.told, what] }),
	},
	view: (h, { active, block, eaten, filters, item, queue, saved, sources, steps, told }) => {
		function tells(what: string) {
			return Message.Told({ what });
		}
		return h.div.class("uses").children(
			PhoneMenu(h),
			LeaveSpace(h, { id: "s1", members: 2, name: "Us two", onLeft: tells("left") }),
			StopAction(h, { current: "a1", onStop: (id) => Message.Told({ what: `stopped ${id}` }) }),
			NoFlakyTests(h, { on: false, repository: "platform" }),
			ChangesetRow(h, { edits: 3, id: "c1", open: true, title: "Winter items" }),
			ChangesetSwitcher(h, { active, creating: false, onCreate: tells("created"), onPick: (id) => Message.Picked({ id }), targets: TARGETS }),
			Households(h, { households: HOUSEHOLDS }),
			ConnectedApps(h, APPS),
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
			DescriptorOrder(h, { changeset: "c1", entries: REGIONS }),
			QueueOrder(h, {
				items: queue.map((id) => ({ count: 2, id, name: QUEUE[id] ?? id })),
				onSort: (sorted) => Message.Sorted({ order: sorted.map(({ id }) => id) }),
				running: false,
			}),
			TimeZone(h, { zone: "Europe/Dublin" }),
			ItemReference(h, { items: ITEMS, onPick: (slug) => Message.Referred({ slug }), slug: item }),
			Sources(h, { items: ITEMS, onPick: (slugs) => Message.Sourced({ slugs }), slugs: sources }),
			StepRows(h, {
				onSelect: ({ label }, on) => Message.Told({ what: `${label} ${on}` }),
				onSort: (sorted) => Message.Stepped({ steps: sorted }),
				rows: steps.flatMap((id) => STEPS[id] ?? []),
				selected: ["s1"],
			}),
			EatingOrder(h, { eaten, onSort: Message.Ate, saved }),
			ErrorReport(h, { stack: "Error: gone\n  at save (plan.ts:12)", steps: ["Opened the plan", "Pressed Save"], title: "The plan was not saved" }),
			SpeakToAssistant(h, { onDraft: (text) => tells(`drafted ${text}`), onSend: (text) => tells(`sent ${text}`) }),
			h.output.children(told.join(", ")),
			NoticeCorner(h, {}),
		);
	},
});
