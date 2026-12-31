// Marginalia, household/client/{Section,Rows,NameSheet}.tsx. Rows that each open a sheet with a form, and a way out inside the sheet.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "#Button.ts";
import { Dialog } from "#Dialog.ts";
import { List } from "#List.ts";
import { ListRow } from "#ListRow.ts";
import { api } from "#test/uses/api.ts";

interface Household {
	readonly id: string;
	readonly members: readonly string[];
	readonly name: string;
}

const NewHousehold = form(api.household.create, (household, { save }) => [household.name("Household name"), save("Save")]);
const EditHousehold = form(api.household.rename, (household, { save }) => [household.name("Household name"), save("Save")]);

function householdRow<M>(h: Html.H<M>, household: Household) {
	const { id, members, name } = household;
	return Dialog(h, "Household", { button: ListRow(h, name, { hint: members.join(", ") }).key(id) }, (close) => [
		EditHousehold(h, { onEmit: { Saved: () => close }, props: household }),
		Button(h, "Leave household", {
			asks: {
				confirm: `Leave ${name}`,
				description:
					members.length === 1
						? "You are the only one in it, so it closes. Your pots stay yours."
						: "The pots you started come with you. To come back you need a new invitation.",
				title: "Leave the household?",
			},
			onDone: close,
			runs: send(api.household.leave, { id }),
			variant: "ghost",
		}),
	]);
}

export function Households<M>(h: Html.H<M>, { households }: { readonly households: readonly Household[] }) {
	const description = "For people who cook together and share their pots.";
	return List(h, "Households").children(
		households.map((household) => householdRow(h, household)),
		Dialog(h, "New household", { button: ListRow(h, "New household"), description }, (close) =>
			NewHousehold(h, { onEmit: { Saved: () => close }, props: {} }),
		),
	);
}
