import { Effect, Schema } from "effect";
import { contract } from "#contract.ts";
import { query } from "#operation.ts";
import { signedIn } from "#readPolicy.ts";

const get = query("get", { readPolicy: signedIn, reads: () => [], success: Schema.String });
const list = query("list", { readPolicy: signedIn, reads: () => [], success: Schema.String });
const Letters = contract("letters", { queries: [get, list] });
// Watching is the only way left to read the archive's list.
const Archive = contract("archive", { queries: [list] }).omit("archive.list");

// The types refuse a query without a policy, so this is what an app without type checks would ship.
Reflect.deleteProperty(get, "readPolicy");
Reflect.deleteProperty(list, "readPolicy");

export const forgottenPolicies = {
	group: Letters.merge(Archive),
	handlers: Letters.application.toLayer({ "letters.get": () => Effect.succeed("A letter"), "letters.list": () => Effect.succeed("Letters") }),
};
