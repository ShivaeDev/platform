import { Option } from "effect";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { TextField } from "#client/TextField.tsx";
import { Button } from "#client/ui/button.tsx";
import type { Notes } from "#generated/modules/notes/Notes.ts";

export function NoteCreate({ client }: { readonly client: ContractClient<typeof Notes> }) {
	const create = useCreate(client.create, { initialValues: { title: "" } });
	const title = useField(create.form, "title");
	const statusMessage = Option.isSome(create.created) ? `Added ${create.created.value.title}` : "Notes are saved to PostgreSQL.";
	return (
		<form
			className="space-y-3"
			onSubmit={(event) => {
				event.preventDefault();
				create.save();
			}}
		>
			<div className="flex flex-col gap-3 sm:flex-row">
				<TextField field={title} label="New note" placeholder="Something to remember" />
				<Button className="sm:mt-7" disabled={create.saving} type="submit">
					{create.saving ? "Adding…" : "Add note"}
				</Button>
			</div>
			<p aria-live="polite" className="text-muted-foreground text-sm">
				{statusMessage}
			</p>
		</form>
	);
}
