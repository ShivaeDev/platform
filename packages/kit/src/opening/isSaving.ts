// What was typed is gone with what holds it, and so is the place that says why it failed. So nothing closes it before the server has answered.
export function isSaving(id: string) {
	const saving = document.getElementById(id)?.querySelector("[aria-busy=true]");
	return saving !== null && saving !== undefined;
}
