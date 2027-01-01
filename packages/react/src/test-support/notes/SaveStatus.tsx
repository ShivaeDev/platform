function wording({ dirty, saving }: { readonly dirty: boolean; readonly saving: boolean }) {
	if (saving) {
		return "One moment…";
	}
	return dirty ? "Unsaved changes" : "All changes saved";
}

export function SaveStatus(state: { readonly dirty: boolean; readonly saving: boolean }) {
	return (
		<p aria-busy={state.saving} aria-live="polite">
			{wording(state)}
		</p>
	);
}
