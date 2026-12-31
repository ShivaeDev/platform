import { Effect, Schema } from "effect";
import { form } from "@shivaedev/form/ui/form.ts";
import type { Profile } from "#account.ts";
import { actions, refreshSession } from "#account.ts";
import { Name } from "#settings/fields.ts";
import { profileView } from "#settings/profileView.ts";
import { settingRow } from "#settings/row.ts";

const changeName = {
	name: "Account.changeName",
	payload: Schema.Struct({ name: Name }),
	run: Effect.fnUntraced(function* (input: { readonly name: string }) {
		yield* (yield* actions).changeName.run(input);
		yield* refreshSession;
	}),
};

const NameForm = form(changeName, (own, { save }) => [own.name("Name", { autocomplete: "name" }), save("Save name")]);

const Setting = settingRow<Profile>({
	content: (h, { name }, { done }) => [NameForm(h, { onEmit: { Saved: () => done() }, props: { name } })],
	name: "NameSetting",
	row: ({ name }) => ({ detail: name, label: "Name" }),
	title: () => "Change name",
});

export const NameRow = profileView({ name: "NameRow", view: (h, { profile }) => Setting(h, { props: profile }) });
