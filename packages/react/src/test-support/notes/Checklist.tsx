import { useField } from "@shivaedev/form/react.ts";
import type { Encoded } from "@shivaedev/form/shape.ts";
import { useFieldAt } from "@shivaedev/form/useFieldAt.ts";
import type { Create } from "#client/create.ts";
import type { NoteDraft } from "#test/notes/Store.ts";
import { TextField } from "#test/notes/TextField.tsx";

type NewNoteFields = Pick<typeof NoteDraft.fields, "items" | "title">;

type NewNoteForm = Create<NewNoteFields, unknown, unknown, unknown>["form"];

type Items = Encoded<NewNoteFields>["items"];

function movedUp(items: Items, index: number) {
	const next = [...items];
	next.splice(index - 1, 0, ...next.splice(index, 1));
	return next;
}

function ChecklistItem({ form, index }: { readonly form: NewNoteForm; readonly index: number }) {
	const items = useField(form, "items");
	const text = useFieldAt(form, ["items", index, "text"]);
	return (
		<li>
			<TextField label={`Item ${index + 1}`} {...text} />
			<button disabled={index === 0} onClick={() => items.onChange(movedUp(items.value, index))} type="button">
				Move item {index + 1} up
			</button>
		</li>
	);
}

export function Checklist({ form }: { readonly form: NewNoteForm }) {
	const items = useField(form, "items");
	return (
		<>
			<ol>
				{items.value.map((item, index) => (
					<ChecklistItem form={form} index={index} key={item.id} />
				))}
			</ol>
			<button onClick={() => items.onChange([...items.value, { id: crypto.randomUUID(), text: "" }])} type="button">
				Add item
			</button>
		</>
	);
}
