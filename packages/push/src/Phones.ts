import { Option, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { Identity } from "@shivaedev/identity/identity.ts";
import { Authenticated } from "@shivaedev/identity/middleware.ts";
import { phonesWire } from "#generated/Phones.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushRegistration } from "#wire.ts";

const Register = command("register", {
	guests: true,
	payload: PushRegistration,
	*run(registration) {
		const { id } = yield* Identity;
		yield* (yield* PushDevices).register(id, registration);
	},
});

const Forget = command("forget", {
	guests: true,
	payload: { token: Schema.String.annotate({ sensitive: true }) },
	*run({ token }) {
		const { id } = yield* Identity;
		const devices = yield* PushDevices;
		if (Option.exists(yield* devices.find(token), ({ owner }) => owner === id)) {
			yield* devices.forget(token);
		}
	},
});

export const Phones = defineModule({ middleware: Authenticated, name: "phones", operations: [Register, Forget], wire: phonesWire });
