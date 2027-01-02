import { Option, Schema } from "effect";
import { expect, it } from "vitest";
import { AskCode, MailedCode } from "#mailedCode.ts";

const read = Schema.decodeUnknownOption(MailedCode);

it("takes six digits as people type and paste them, also from an Arabic, a Persian and a Japanese keyboard", () => {
	const typed = [" 042 137 ", "042-137", "Your code: 042137", "٠٤٢١٣٧", "۰۴۲۱۳۷", "０４２１３７"];
	expect(typed.map((text) => Option.getOrNull(read(text)))).toStrictEqual(typed.map(() => "042137"));
	expect(["", "04213", "0421378"].filter((text) => Option.isSome(read(text)))).toStrictEqual([]);
});

it("an address is the same with capital letters and a space, as a phone writes it", () => {
	expect(Schema.decodeUnknownSync(AskCode)({ email: " Alice@Example.test " })).toStrictEqual({ email: "alice@example.test" });
});
