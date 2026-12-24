import { DateTime, Schema } from "effect";

const System = Schema.Literals(["android", "ios"]);
const Digits = Schema.String.check(Schema.isPattern(/^\d{1,10}$/u));

// What a phone says about itself when it asks for a newer page: never who holds it.
export const AskingPhone = Schema.Struct({ build: Digits, builtAt: Digits, system: System });

export function askingPhone(system: typeof System.Type, build: number, builtAt: number): string {
	return new URLSearchParams({ build: `${build}`, builtAt: `${builtAt}`, system }).toString();
}

export function phoneName({ build, builtAt, system }: typeof AskingPhone.Type): string {
	const day = DateTime.formatIsoDateUtc(DateTime.makeUnsafe(Number(builtAt) * 1000));
	return `${system === "ios" ? "iPhone" : "Android"} ${Number(build)}, page of ${day}`;
}
