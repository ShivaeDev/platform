import { Schema } from "effect";
import { expect, it } from "vitest";
import { fieldRejection } from "@shivaedev/contract/rejection.ts";
import { Conflict, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fieldRejectionOf } from "#fieldRejection.ts";

const Account = Schema.Struct({ email: Schema.String, name: Schema.String });

class NameTaken extends Schema.TaggedError<NameTaken>()("NameTaken", fieldRejection(Account, ["name"])) {}

it.each([
	[
		"a rejection the feature declared for one of its fields",
		new NameTaken({ field: "name", message: "Ada is taken" }),
		{ field: "name", message: "Ada is taken" },
	],
	["a conflict on a field of the form", new Conflict({ field: "name", message: "Already used" }), { field: "name", message: "Already used" }],
	["a conflict on a field the form does not have", new Conflict({ field: "slug", message: "Already used" }), undefined],
	["a conflict that names no field", new Conflict({ message: "Changed elsewhere" }), undefined],
	["a failure that is no rejection", new ServiceUnavailable({ message: "Directory is offline" }), undefined],
])("%s goes to the field it names, or to none", (_failure, error, rejection) => {
	expect(fieldRejectionOf(Account)(error)).toStrictEqual(rejection);
});
