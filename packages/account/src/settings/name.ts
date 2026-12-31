import { Effect, Schema } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import type { AccountAuth } from "#AccountAuth.ts";
import type { Profile } from "#Profile.ts";
import { Name } from "#settings/fields.ts";
import { settingRow } from "#settings/settingRow.ts";

export function nameSetting({ actions: { changeName }, session }: AccountAuth) {
	if (changeName === undefined) {
		return;
	}
	// The session carries the name that the menu shows.
	const shows = Effect.flatMap(PageRegistry, (page) => Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, page));
	const NameForm = form(
		{
			name: changeName.name,
			payload: Schema.Struct({ name: Name }),
			run: (input) => Effect.tap(changeName.run(input), Effect.ignore(shows)),
		},
		(own, { save }) => [own.name("Name", { autocomplete: "name" }), save("Save name")],
	);
	return settingRow<Profile>({
		content: (h, { name }, { done }) => [NameForm(h, { onEmit: { Saved: () => done() }, props: { name } })],
		name: "NameSetting",
		row: ({ name }) => ({ detail: name, label: "Name" }),
		title: () => "Change name",
	});
}
