import { Context, type Effect, type Semaphore } from "effect";
import type { DraftSession } from "#adapters/draftSession.ts";

export type DraftOperation<A> = A | Effect.Effect<A, unknown>;

export interface DraftStorage {
	readonly getItem: (key: string) => DraftOperation<string | null>;
	readonly keys: (start: string) => DraftOperation<readonly string[]>;
	readonly removeItem: (key: string, expected?: string) => DraftOperation<void>;
	readonly setItem: (key: string, value: string, expected?: string) => DraftOperation<void>;
	readonly subscribe?: (key: string, listener: (value: string | null) => void) => () => void;
}

export class DraftStorageProvider extends Context.Service<DraftStorageProvider, () => DraftStorage>()("@shivaedev/form/DraftStorageProvider") {}

export interface StoredFile {
	readonly bytes: ArrayBuffer;
	readonly type: string;
}

export interface DraftFiles {
	readonly getItem: (key: string) => DraftOperation<StoredFile | undefined>;
	readonly keys: (start: string) => DraftOperation<readonly string[]>;
	readonly removeItem: (key: string) => DraftOperation<void>;
	readonly setItem: (key: string, file: StoredFile) => DraftOperation<void>;
}

export interface DraftPersistence {
	readonly files: DraftFiles;
	readonly now: () => number;
	// Every session of the page takes its turn here, so a removal comes after each write that was asked for before it.
	readonly queue: Semaphore.Semaphore;
	readonly storage: () => DraftOperation<DraftStorage>;
}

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
