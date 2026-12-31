import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { highlighted } from "#client/highlighted.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import { TOLD } from "#modules/chalk/shapes.ts";

export function codeOf({ source }: ContractClient<typeof Board>) {
	return part("Code", {
		props: { part: Schema.Literals(TOLD) },
		queries: (asked) => ({ source: source.query(asked) }),
		view: (h, { source: { code, file } }) => h.div(h.p.class("file").children(file), highlighted(h, code)),
	});
}
