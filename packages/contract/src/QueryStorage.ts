import { Context, type Effect } from "effect";
import { browserQueryStorage } from "#adapters/browserQueryStorage.ts";

export type QueryStorageOperation<A> = A | Effect.Effect<A, unknown>;

export interface StoredQuery {
	readonly key: string;
	readonly used: number;
	readonly value: string;
}

export interface QueryStorage {
	readonly clear: (user?: string) => QueryStorageOperation<void>;
	readonly getAll: (user: string) => QueryStorageOperation<readonly StoredQuery[]>;
	readonly removeItems: (user: string, keys: readonly string[]) => QueryStorageOperation<void>;
	readonly setItems: (user: string, entries: readonly StoredQuery[]) => QueryStorageOperation<void>;
}

export type QueryStorageProvider = () => QueryStorage;

export const QueryStorageProvider = Context.Reference<QueryStorageProvider>("@shivaedev/contract/QueryStorageProvider", {
	defaultValue: () => () => browserQueryStorage,
});
