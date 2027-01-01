import { Cause, Effect, Option } from "effect";
import { Command } from "effect/ui";
import { messageOf } from "@shivaedev/client/chosenFailure.ts";
import { idOf } from "@shivaedev/client/ui/Sendable.ts";
import { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { SendServices, SendWay } from "@shivaedev/client/ui/Sending.ts";
import { noticeOf, type Says } from "@shivaedev/client/ui/says.ts";
import { keepWay } from "@shivaedev/client/ui/sendWays.ts";
import { failureKind } from "@shivaedev/contract/failureKind.ts";
import { rejectedField } from "@shivaedev/errors/rejectedField.ts";
import { FormMessage } from "#ui/core/FormMessage.ts";
import type { FormDrafts } from "#ui/drafts/form.ts";
import type { SaveOnce } from "#ui/saving/saveOnce.ts";
import type { Values } from "#ui/schema/Plan.ts";
import type { Save } from "#ui/state/saving.ts";

export interface Saves {
	readonly name: string;
	readonly run: (input: Values) => Effect.Effect<unknown, unknown, SendServices>;
	readonly subject?: string | undefined;
}

// A refusal that names a field stands beside it. Once the form is gone, the corner of the page tells it like every other one.
const chooses: SendWay["chooses"] = (error, _save, gone) => {
	if (Option.isSome(rejectedField(error)) && !gone) {
		return { _tag: "silent" };
	}
	const message = failureKind(error) === "app" ? messageOf(error) : "";
	return message === "" ? undefined : { _tag: "message", message };
};

function refusalOf(cause: Cause.Cause<unknown>) {
	const rejected = Option.flatMap(Cause.findErrorOption(cause), rejectedField);
	return FormMessage.Refused(Option.getOrElse(rejected, () => ({ field: null, message: "" })));
}

export function saveCommand(command: Saves, { once }: SaveOnce, { settle }: FormDrafts) {
	return (save: Save, says: Says<unknown> | undefined) => {
		const way = keepWay(() => ({
			chooses,
			inputOf: ({ input }: Save) => input,
			retries: false,
			run: ({ asked, draft, input, typed }: Save) =>
				once(
					draft,
					asked,
					Effect.tap(
						Effect.suspend(() => command.run(input)),
						() => settle(draft, typed),
					),
				),
			says: says === undefined ? undefined : (value: unknown) => noticeOf(says, value),
		}));
		return SendCommand.make({ command: idOf(command), input: save, way }).pipe(
			Command.match({ onFailure: refusalOf, onSuccess: (value: unknown) => FormMessage.Saved({ value }) }),
		);
	};
}
