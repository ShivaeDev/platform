import { Stream } from "effect";
import { HostVersion } from "@shivaedev/contract/HostVersion.ts";

export function hostVersionLayer(script: string | undefined) {
	return HostVersion.application.toLayer({
		"platform.hostVersion.watch": () => (script === undefined ? Stream.never : Stream.concat(Stream.succeed(script), Stream.never)),
	});
}
