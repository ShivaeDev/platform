import { Predicate } from "effect";
import { parentChannel } from "#host/adapters/process.ts";
import type { HostReadouts } from "#host/processProtocol.ts";

function requested(line: string) {
	try {
		const message: unknown = JSON.parse(line);
		return Predicate.hasProperty(message, "type") && message.type === "host-readouts";
	} catch {
		return false;
	}
}

// Listening keeps the channel referenced, as a parent waiting for readouts needs the host to stay up to answer.
export function listenReadouts(read: () => typeof HostReadouts.Type) {
	const channel = parentChannel();
	let rest = "";
	function received(text: string) {
		const lines = `${rest}${text}`.split("\n");
		rest = lines.pop() ?? "";
		for (const line of lines) {
			if (requested(line)) {
				channel.write(`${JSON.stringify(read())}\n`);
			}
		}
	}
	channel.on("data", received);
	channel.ref();
	return () => {
		channel.off("data", received);
		channel.unref();
	};
}
