import { indexedStore } from "#adapters/indexedStore.ts";
import type { StoredQuery } from "#QueryStorage.ts";

const DATABASE = "@shivaedev/contract/queries";

interface StoredRow extends StoredQuery {
	readonly user: string;
}

interface IndexedHost {
	readonly factory: IDBFactory;
	readonly keyRange: typeof IDBKeyRange;
}

export function indexedQueryRows(host: () => IndexedHost) {
	const results = indexedStore({ database: DATABASE, options: { keyPath: ["user", "key"] }, store: "results" }, () => host().factory);
	// Rows are keyed [user, key]; an array sorts after every string, so [user, []] closes the range of one user's rows.
	function userRows(user: string) {
		return host().keyRange.bound([user], [user, []]);
	}
	return {
		clear: (user?: string) => results("readwrite", (store) => (user === undefined ? store.clear() : store.delete(userRows(user)))),
		getAll: async (user: string): Promise<StoredQuery[]> => {
			const rows = await results<StoredRow[]>("readonly", (store) => store.getAll(userRows(user)));
			return (rows ?? []).map(({ key, used, value }) => ({ key, used, value }));
		},
		removeItems: (user: string, keys: readonly string[]) =>
			results("readwrite", (store) => {
				for (const key of keys) {
					store.delete([user, key]);
				}
				return undefined;
			}),
		setItems: (user: string, entries: readonly StoredQuery[]) =>
			results("readwrite", (store) => {
				for (const entry of entries) {
					store.put({ ...entry, user });
				}
				return undefined;
			}),
	};
}
