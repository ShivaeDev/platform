import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { highlighted } from "#client/highlighted.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import type { PARTS } from "#modules/chalk/shapes.ts";

interface Props {
	readonly part: (typeof PARTS)[number];
}

export function codeOf({ source }: ContractClient<typeof Board>) {
	return queryView({
		name: "Code",
		queries: ({ part }: Props) => ({ source: source.query({ part }) }),
		view: (h, { source: { code, file } }) => h.div(h.p.class("file").children(file), highlighted(h, code)),
	});
}
