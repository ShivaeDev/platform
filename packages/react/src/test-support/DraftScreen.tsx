import { RegistryContext } from "@effect/atom-react";
import { Option } from "effect";
import { useContext } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useEditor } from "#client/editor.ts";
import { Alert } from "#test/Alert.tsx";
import { DraftFields, draftRuntime, type ScreenProps, type ViewEditor } from "#test/draftFields.ts";

export function DraftScreen({ held, persistedDraft, query, save }: ScreenProps) {
	held.registry = useContext(RegistryContext);
	const editor = useEditor({ run: save, runtime: draftRuntime }, { fields: DraftFields, persistedDraft, query, values: (row) => row });
	held.current = editor;
	if (!editor.form) {
		return null;
	}
	return <DraftInputs editor={editor} />;
}

export function ShownDraft({ visible, ...draft }: ScreenProps & { readonly visible: boolean }) {
	if (!visible) {
		return null;
	}
	return <DraftScreen {...draft} />;
}

function DraftInputs({ editor }: { readonly editor: ViewEditor }) {
	if (!editor.form) {
		throw new Error("Expected an editor form");
	}
	const name = useField(editor.form, "name");
	const quantity = useField(editor.form, "quantity");
	const status = editor.dirty ? "Unsaved" : "Saved";
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				editor.save();
			}}
		>
			<label>
				Name
				<input name="name" onChange={(event) => name.onChange(event.target.value)} value={name.value} />
			</label>
			<label>
				Quantity
				<input name="quantity" onChange={(event) => quantity.onChange(event.target.value)} value={quantity.value} />
			</label>
			<button disabled={editor.saving} type="submit">
				Save
			</button>
			<button onClick={() => editor.form?.revert()} type="button">
				Revert
			</button>
			<Alert message={Option.getOrUndefined(Option.as(editor.failure, "Save failed"))} />
			<output data-saving={editor.saving}>{status}</output>
		</form>
	);
}
