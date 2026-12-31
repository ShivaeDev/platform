// What was typed is gone with what holds it, and so is the place that says why it failed. So nothing closes it before the server has answered.
export function isSaving(id: string) {
	// Only a control saves. A photo on its way is busy too, and goes on without what holds it.
	const saving = document.getElementById(id)?.querySelector(":is(button, input, select, fieldset, [role=group], [role=radiogroup])[aria-busy=true]");
	return saving !== null && saving !== undefined;
}
