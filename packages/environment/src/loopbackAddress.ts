import { Result } from "effect";
import * as NetAddress from "effect/net/NetAddress";

export function loopbackAddress(address: string) {
	return Result.match(NetAddress.ipFromString(address), {
		onFailure: () => false,
		onSuccess: (parsed) => NetAddress.isLoopback(NetAddress.toCanonical(parsed)),
	});
}
