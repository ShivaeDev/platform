declare const location: { readonly href: string } | undefined;

export function pageRpcUrl() {
	if (typeof location === "undefined") {
		throw new Error(
			"This client does not know its host, because it runs outside a page.\nhelp: Pass url or protocol to makeClient, or name the host with nameHost from @shivaedev/contract/namedHost.ts before the client is first used.",
		);
	}
	return new URL("/rpc", location.href).href;
}
