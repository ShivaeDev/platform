import { namedHost } from "@shivaedev/contract/namedHost.ts";

export function hostOrigin(): string {
	return namedHost()?.origin ?? window.location.origin;
}
