import { Context, type Effect } from "effect";

export type DraftOperation<A> = A | Effect.Effect<A, unknown>;

export interface DraftStorage {
	readonly getItem: (key: string) => DraftOperation<string | null>;
	readonly keys: (start: string) => DraftOperation<readonly string[]>;
	readonly removeItem: (key: string, expected?: string) => DraftOperation<void>;
	readonly setItem: (key: string, value: string, expected?: string) => DraftOperation<void>;
	readonly subscribe?: (key: string, listener: (value: string | null) => void) => () => void;
}

export class DraftStorageProvider extends Context.Service<DraftStorageProvider, () => DraftStorage>()("@shivaedev/client/DraftStorageProvider") {}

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
