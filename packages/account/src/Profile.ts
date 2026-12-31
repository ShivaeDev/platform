import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Account, identityAccountWire } from "@shivaedev/identity/generated/Account.ts";

export type AccountClient = ContractClient<typeof Account>;
export type Profile = (typeof identityAccountWire)["profile"]["success"]["Type"];
export type SignInAccount = Profile["signIns"][number];
