import { Schema } from "effect";
import { permission } from "@shivaedev/access/permission.ts";
import { role } from "@shivaedev/access/role.ts";
import { roleSet } from "@shivaedev/access/roleSet.ts";
import { accountSubject } from "@shivaedev/identity/subject.ts";

export const ReadNotes = permission("notes.read");
const EditAccount = permission("account.edit");
export const Roles = roleSet(role("member", []), role("reviewer", [ReadNotes.any]), role("owner", [ReadNotes.any, EditAccount.any]));

export class NotYourAccount extends Schema.TaggedError<NotYourAccount>()("NotYourAccount", { account: Schema.String }) {}
export const actsForAccount = accountSubject({
	deny: (account) => new NotYourAccount({ account }),
	permission: EditAccount,
	refusal: NotYourAccount,
});
