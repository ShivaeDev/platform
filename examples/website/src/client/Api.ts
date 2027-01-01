import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";

// The typed clients for the two halves of the server: `board` reads what everybody sees, `visitor` saves what this visitor does.
export interface Api {
	readonly board: ContractClient<typeof Board>;
	readonly visitor: ContractClient<typeof Visitor>;
}
