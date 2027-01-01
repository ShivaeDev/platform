import { Option, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { CurrentSession, Identity } from "@shivaedev/identity/identity.ts";
import { AuthenticatedUser } from "@shivaedev/identity/middleware.ts";
import { phonesWire } from "#generated/Phones.ts";
import { choicesOf } from "#server/choicesOf.ts";
import { chooseKind } from "#server/chooseKind.ts";
import { pushChoices } from "#server/PushChoices.ts";
import { PushDevices } from "#server/PushDevices.ts";
import { PushNews } from "#server/PushNews.ts";
import { registerDevice } from "#server/registerDevice.ts";
import { PushRegistration } from "#wire.ts";

const Register = command("register", {
	payload: PushRegistration,
	*run(registration) {
		const { id } = yield* Identity;
		yield* registerDevice(id, registration, Option.getOrNull(yield* CurrentSession));
	},
});

const Forget = command("forget", {
	payload: { token: Schema.String.annotate({ sensitive: true }) },
	*run({ token }) {
		const { id } = yield* Identity;
		yield* (yield* PushDevices).delete({ owner: id, token });
	},
});

const News = query("news", {
	reads: (_payload, viewer) => Option.match(viewer, { onNone: () => [], onSome: ({ id }) => [pushChoices.bucket.owner(id)] }),
	*run() {
		const { id } = yield* Identity;
		const chosen = yield* choicesOf(id);
		return (yield* PushNews).map(({ detail, kind, label, quiet, sound, startsOff }) => ({
			chosen: chosen.has(kind),
			detail: detail ?? null,
			kind,
			label,
			quiet,
			silent: chosen.get(kind)?.silent ?? false,
			sound: sound ?? null,
			wanted: chosen.get(kind)?.wanted ?? !startsOff,
		}));
	},
});

const Choose = command("choose", {
	payload: { kind: Schema.String, silent: Schema.optionalKey(Schema.Boolean), wanted: Schema.Boolean },
	*run({ kind, silent, wanted }) {
		const { id } = yield* Identity;
		if ((yield* PushNews).some((news) => news.kind === kind)) {
			yield* chooseKind(id, kind, { silent, wanted });
		}
	},
});

export const Phones = defineModule({ middleware: AuthenticatedUser, name: "phones", operations: [Register, Forget, News, Choose], wire: phonesWire });
