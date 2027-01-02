import { expect, it } from "vitest";
import { SealedMessage } from "@shivaedev/push/wire.ts";
import { javaMessage } from "#projects/push/java/message.ts";
import { SWIFT_SEAL } from "#projects/push/swift/seal.ts";

function found(text: string, pattern: RegExp) {
	return Array.from(text.matchAll(pattern), ({ groups }) => groups?.key ?? "");
}

// A misspelled key would only be a part that is missing on the phone.
it("Java and Swift read each part that the server sends, and nothing else", () => {
	const java = found(javaMessage("com.example.notes"), /\b(?:message\.(?:get|opt)\w+)\("(?<key>\w+)"/gu);
	const swift = found(SWIFT_SEAL, /^ {4}let (?<key>\w+): /gmu);
	expect(new Set([...java, ...swift])).toStrictEqual(new Set(Object.keys(SealedMessage.fields)));
});
