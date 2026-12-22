import { useState } from "react";
import { form } from "@shivaedev/form/form.ts";
import { useField, usePersistedDraft } from "@shivaedev/form/react.ts";
import { useCreate } from "#client/create.ts";
import type { ProbeProps } from "#test/createDraftFields.ts";
import { DraftFields, draftInitial, draftRuntime } from "#test/draftFields.ts";

function HookProbe({ create, held, persistence }: ProbeProps) {
	held.created = useCreate(
		{ run: create, runtime: draftRuntime },
		{ fields: DraftFields, initialValues: draftInitial, persistedDraft: { key: "create-draft", ...persistence } },
	);
	held.form = held.created.form;
	const name = useField(held.form, "name");
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				held.created?.save();
			}}
		>
			<input name="name" onChange={(event) => name.onChange(event.target.value)} value={name.value} />
			<button type="submit">Save</button>
			<output data-saving={held.created.saving} />
		</form>
	);
}
function DirectProbe({ create, held, persistence }: ProbeProps) {
	const persistedDraft = usePersistedDraft({ key: "direct-draft", ...persistence });
	const [currentForm] = useState(() => form(DraftFields, { initialValues: draftInitial, onSubmit: create, persistedDraft, runtime: draftRuntime }));
	held.form = currentForm;
	const name = useField(currentForm, "name");
	return <input name="name" onChange={(event) => name.onChange(event.target.value)} value={name.value} />;
}

export function CreateDraftProbe({ direct, ...probe }: ProbeProps & { readonly direct: boolean }) {
	if (direct) {
		return <DirectProbe {...probe} />;
	}
	return <HookProbe {...probe} />;
}
