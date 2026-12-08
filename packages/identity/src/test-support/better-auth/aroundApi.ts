// Stories watch or break the provider's own lookups while the mounted session provider still makes every call.
export function aroundApi(
	auth: { readonly api: object },
	name: "getSession" | "listUserAccounts",
	around: (headers: Headers, call: () => Promise<unknown>) => Promise<unknown>,
) {
	const original: unknown = Reflect.get(auth.api, name);
	if (typeof original !== "function") {
		throw new Error(`Better Auth has no ${name} endpoint`);
	}
	Reflect.set(auth.api, name, (options: { readonly headers: Headers }) =>
		around(options.headers, (): Promise<unknown> => Reflect.apply(original, auth.api, [options])),
	);
}
