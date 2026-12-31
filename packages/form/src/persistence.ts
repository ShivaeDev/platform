import type { DraftSession } from "@shivaedev/client/adapters/draftSession.ts";

export interface PersistedDraftConfig {
	readonly key: string;
	readonly session: DraftSession | undefined;
}

export interface StoredValues<TValues> {
	// For an edited field this is the value that the edit grew from.
	readonly baseline: TValues;
	readonly edited: readonly string[];
	readonly values: TValues;
}

export interface Persistence<TValues> {
	readonly clear: (revision?: string) => void;
	readonly observe: (receive: (values: StoredValues<TValues> | undefined, late: boolean) => boolean) => () => void;
	readonly revision: () => () => string | undefined;
	readonly write: (baseline: TValues, values: TValues, edited: readonly string[], sameInput?: boolean) => void;
}
