import { useAtomMount } from "@effect/atom-react";
import { Option, Schema } from "effect";
import { useId } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useEditor } from "#client/editor.ts";
import { Settings } from "#test/settings-example/contract.ts";
import type { makeClient } from "#test/settings-example/makeClient.ts";

const Draft = Schema.Struct({
	...Settings.fields,
	pageSize: Schema.NumberFromString,
});
function useSettingsEditor(client: ReturnType<typeof makeClient>) {
	useAtomMount(client.connection);
	return useEditor(client.api.save, {
		failures: { Missing: "silent", Unavailable: "silent" },
		fields: Draft,
		fixed: { entityId: client.entityId },
		query: client.query,
	});
}
type SettingsForm = ReturnType<typeof useSettingsEditor>["form"];
function Fields({ form }: { readonly form: NonNullable<SettingsForm> }) {
	const errorId = useId();
	const title = useField(form, "title");
	const pageSize = useField(form, "pageSize");
	return (
		<fieldset>
			<label>
				Title
				<input name="title" onChange={(event) => title.onChange(event.target.value)} value={title.value} />
			</label>
			<label>
				Rows per page
				<input
					aria-describedby={errorId}
					aria-invalid={pageSize.error !== undefined}
					name="pageSize"
					onChange={(event) => pageSize.onChange(event.target.value)}
					value={pageSize.value}
				/>
			</label>
			<span id={errorId} role="alert">
				{pageSize.error}
			</span>
		</fieldset>
	);
}
function LoadedFields({ form }: { readonly form: SettingsForm }) {
	if (form === undefined) {
		return null;
	}
	return <Fields form={form} />;
}
export function Editor({ client }: { readonly client: ReturnType<typeof makeClient> }) {
	const editor = useSettingsEditor(client);
	const row = Option.getOrUndefined(editor.query.data);
	const draftStatus = editor.dirty ? "Unsaved changes" : "Saved";
	const status = editor.saving ? "Saving" : draftStatus;
	const shown = row !== undefined && `${row.title} / ${row.pageSize}`;
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				editor.save();
			}}
		>
			<output>{shown}</output>
			<LoadedFields form={editor.form} />
			<button disabled={!editor.form || editor.saving} type="submit">
				Save
			</button>
			<span role="status">{status}</span>
		</form>
	);
}
