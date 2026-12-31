import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Runs } from "#effectui/form/apps/asIs.ts";
import type { Described, NewLooseEnd } from "#effectui/form/apps/schemas.ts";
import { type FieldsOf, form, type Ui } from "#effectui/form/form.ts";

const kinds = { do: "Things to do", eat: "Food", ideas: "Ideas", names: "Names", shop: "Shopping", watch: "Movies and series" };
export const createSpace = (run: Runs<"CreateSpace">) =>
	form(run, (space, { hint, save }) => [
		space.name("Space name", { placeholder: "e.g. Ada and Bea" }),
		space.kinds("What do you want to decide together?", kinds),
		hint("Each one becomes a list. You can add more at any time."),
		save("Create space", "Creating…"),
	]);
// The name follows the kind until someone writes their own.
export const createList = (run: Runs<"CreateList">) =>
	form(run, (list, { save }) => [
		list.kind("What is it for?", kinds, {
			sets: (kind) => (list.name.value === undefined || Object.values(kinds).includes(list.name.value) ? { name: kinds[kind] } : {}),
		}),
		list.name("List name"),
		save("Create list", "Creating…"),
	]);
export const rateItem = (run: Runs<"Rate">) =>
	form(run, (rate, { h, save }) => [
		rate.stars("Your rating", (stars) =>
			h.div.children(
				([1, 2, 3, 4, 5] as const).map((each) =>
					stars.pick(h.label, each, each === 1 ? "1 star" : `${each} stars`).children(each <= (stars.value ?? 0) ? "★" : "☆"),
				),
			),
		),
		rate.note("Your note", { placeholder: "What stayed with you?" }),
		save("Save rating"),
	]);
export const planSurprise = (run: Runs<"PlanSurprise">) =>
	form(run, (plan, { save }, { partner }: { readonly partner: string }) => [
		plan.day("Which day?"),
		plan.hint(`What should ${partner} know?`, { placeholder: "Bring warm shoes" }),
		save(`Tell ${partner} the day`),
	]);
export const planItem = (run: Runs<"PlanItem">) =>
	form(run, (plan, { dirty, save }) => [
		plan.day("Which day?"),
		dirty && save(plan.day.value == null ? "Plan it, no day yet" : `Plan it for ${plan.day.value}`),
	]);
export const setCountry = (run: Runs<"SetCountry">) =>
	form(run, (space, { autosave }, { countries }: { readonly countries: readonly (readonly [string, string])[] }) => [
		space.country("Streaming country", countries),
		autosave("Streaming services are shown for this country, for both of you."),
	]);

// Stands for the app's photo picker: it uploads by itself and says which photo it has.
const Chose = UiSchema.TaggedEnum({ Chose: { id: Schema.String } });
export const PhotoPicker = Html.component({ events: Chose, message: Chose, model: Schema.Null, name: "PhotoPicker" }).make({
	init: () => null,
	update: ($, chose) => $.emit(chose),
	view: (h) =>
		h.button
			.attr("type", "button")
			.on("click", Chose.Chose({ id: "photo-1" }))
			.children("Add a photo"),
});
type ItemView = FieldsOf<typeof Described>;
type Asked = readonly (keyof typeof detail)[];
const detail = {
	day: (details: ItemView["details"]) => details.day("Only on this day"),
	link: (details: ItemView["details"]) => details.link("Link", { placeholder: "example.com" }),
	place: (details: ItemView["details"]) => details.place("Place", { placeholder: "Name and town, or an address" }),
	price: (details: ItemView["details"]) => details.price("Price", { 0: "Free", 1: "€", 2: "€€", 3: "€€€", null: "Any" }),
	ways: (details: ItemView["details"]) => details.ways("How", { cook: "Cook", order: "Order in", out: "Go out" }),
	distance: (details: ItemView["details"]) =>
		details.distance("How far", { day_trip: "Day trip", nearby: "Nearby", null: "Any", travel: "Further away" }),
};
const itemView = ({ description, details, photoId, title }: ItemView, { h, hint, set }: Ui<typeof Described>, { asked }: { readonly asked: Asked }) =>
	[
		title("Title"),
		description("Note"),
		...asked.map((name) => detail[name](details)),
		photoId.value ? hint("The one you chose") : PhotoPicker(h, { onEmit: { Chose: ({ id }) => set({ photoId: id }) } }),
	] as const;
export const addItem = (run: Runs<"AddItem">) =>
	form(run, (item, ui, given: { readonly asked: Asked }) => [
		...itemView(item, ui, given),
		item.sayYes("Say yes to it too"),
		ui.save("Add item", "Adding…"),
	]);
export const editItem = (run: Runs<"EditItem">) =>
	form(run, (item, ui, given: { readonly asked: Asked }) => [...itemView(item, ui, given), ui.save("Save changes")]);

const looseEndView = (entry: FieldsOf<typeof NewLooseEnd>, { save }: Ui) => [
	entry.title("Title"),
	entry.question("Open question"),
	entry.sources("Sources"),
	entry.kind("Kind", { loose_end: "Loose end", needs_more: "Needs more" }),
	save("Save entry"),
];
export const newLooseEnd = (run: Runs<"NewLooseEnd">) => form(run, looseEndView);
export const editLooseEnd = (run: Runs<"LooseEndEdit">) => form(run, looseEndView);
export const login = (run: Runs<"Login">) =>
	form(run, (own, { save }) => [
		own.username("Username", { autocomplete: "username" }),
		own.password("Password", { autocomplete: "current-password" }),
		save("Sign in", "Signing in…"),
	]);
export const choosePassword = (run: Runs<"ChoosePassword">) =>
	form(run, (own, { save }) => [
		own.newPassword("New password", { autocomplete: "new-password" }),
		own.confirmPassword("Confirm password", { autocomplete: "new-password" }),
		save("Set password", "Setting password…"),
	]);
