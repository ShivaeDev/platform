interface SavedDraft {
	readonly updatedAt: number;
	readonly values: Readonly<Record<string, unknown>>;
}

export function savedDraft(key: string) {
	const draft: SavedDraft | null = JSON.parse(window.localStorage.getItem(key) ?? "null");
	return draft;
}
