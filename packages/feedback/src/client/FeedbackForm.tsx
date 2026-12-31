import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { type Cause, Option } from "effect";
import type { ChangeEvent } from "react";
import { useField } from "@shivaedev/form/react.ts";
import { useCreate } from "@shivaedev/react/client/create.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { useFailureWords } from "@shivaedev/react/client/useFailureWords.ts";
import { whatGoesAlong } from "#client/whatGoesAlong.ts";
import { FeedbackText, LONGEST_TEXT } from "#feedbackEntry.ts";
import { Feedback } from "#generated/Feedback.ts";

export function FeedbackForm({ crash, label }: { readonly crash?: string; readonly label: string }) {
	const router = useRouter<AnyRouter>();
	const send = useCreate(useClient(Feedback).send, {
		fields: FeedbackText,
		initialValues: { text: "" },
		input: ({ text }) => ({ ...whatGoesAlong(router), text, ...(crash === undefined ? {} : { crash }) }),
		silent: true,
	});
	const field = useField(send.form, "text");
	if (Option.isSome(send.created)) {
		return <p role="status">Thank you. Your words have arrived.</p>;
	}
	function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
		field.onChange(event.target.value);
	}
	return (
		<form className="grid min-w-0 gap-3 text-left" method="post" onSubmit={send.save}>
			<label className="grid gap-2 font-medium">
				{label}
				<textarea
					className="border-input bg-background w-full rounded-md border p-3 text-base font-normal"
					maxLength={LONGEST_TEXT}
					onChange={handleChange}
					rows={4}
					value={field.value}
				/>
			</label>
			<GoesAlong crash={crash} />
			<SendFailure cause={send.cause} />
			<button
				className="bg-primary text-primary-foreground min-h-11 justify-self-end rounded-md px-4 font-medium disabled:opacity-50"
				disabled={send.saving || field.value.trim() === ""}
				type="submit"
			>
				Send
			</button>
		</form>
	);
}

function CrashAlong({ crash }: { readonly crash: string | undefined }) {
	if (crash === undefined) {
		return null;
	}
	return (
		<>
			<dt>Error</dt>
			<dd>Which one broke this page</dd>
		</>
	);
}

function GoesAlong({ crash }: { readonly crash: string | undefined }) {
	return (
		<dl aria-label="Sent along" className="text-muted-foreground grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm wrap-anywhere">
			<dt>From</dt>
			<dd>Your name and email address</dd>
			<dt>Page</dt>
			<dd>The one you are on</dd>
			<dt>Before</dt>
			<dd>Your last steps in the app, without what you typed</dd>
			<dt>App</dt>
			<dd>The version that runs now</dd>
			<CrashAlong crash={crash} />
		</dl>
	);
}

function SendFailure({ cause }: { readonly cause: Option.Option<Cause.Cause<unknown>> }) {
	const words = useFailureWords(cause);
	if (words === undefined) {
		return null;
	}
	return (
		<p className="text-destructive text-sm" role="alert">
			{words}
		</p>
	);
}
