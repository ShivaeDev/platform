import { connect } from "@shivaedev/client/ui/connect.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { contracts } from "#generated/client/contracts.ts";

export const { api, client } = connect({ ...contracts, account: Account });
