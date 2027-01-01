export interface IndexedStore {
	readonly database: string;
	readonly options?: IDBObjectStoreParameters;
	readonly store: string;
}

// One store in a database of its own. Each call is one transaction, and answers once the browser has written it.
export function indexedStore({ database, options, store }: IndexedStore, factory: () => IDBFactory) {
	let opened: Promise<IDBDatabase> | undefined;
	function open(): Promise<IDBDatabase> {
		opened ??= new Promise<IDBDatabase>((resolve, reject) => {
			const request = factory().open(database, 1);
			request.onupgradeneeded = () => {
				request.result.createObjectStore(store, options);
			};
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		}).catch((error: unknown) => {
			opened = undefined;
			throw error;
		});
		return opened;
	}
	return async function results<A>(mode: IDBTransactionMode, run: (rows: IDBObjectStore) => IDBRequest<A> | undefined) {
		const db = await open();
		return new Promise<A | undefined>((resolve, reject) => {
			const transaction = db.transaction(store, mode);
			const request = run(transaction.objectStore(store));
			transaction.oncomplete = () => resolve(request?.result);
			transaction.onerror = () => reject(transaction.error);
			transaction.onabort = () => reject(transaction.error);
			// Safari stops a page that somebody leaves, and a transaction it had not ended then locks the store for every later page.
			transaction.commit();
		});
	};
}
