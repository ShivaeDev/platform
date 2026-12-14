import { Result, Schema } from "effect";

// The phone reaches a server on the computer under the phone's own name localhost, and no other name may go unencrypted.
export const DevelopmentHost = Schema.String.check(
	Schema.makeFilter(
		(value) => /^http:\/\/localhost:[1-9]\d*$/u.test(value) && Result.getOrUndefined(Result.try(() => new URL(value).origin)) === value,
		{
			expected: "the address of a server on this computer with its port, such as http://localhost:3000",
		},
	),
);
