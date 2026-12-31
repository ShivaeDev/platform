import { Effect, type Schema } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { AtomServices } from "@shivaedev/client/AtomServices.ts";
import { form } from "@shivaedev/form/form.ts";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
import type { Decoded, Encoded, FieldFailure, Fields, Form, Name, Services, Submitter } from "@shivaedev/form/shape.ts";
import type { AttachmentList } from "#client/attachmentList.ts";

export interface SubmissionConfig<TFields extends Fields, A, E, R, TRuntimeError> {
	readonly attachments?: (() => readonly AttachmentList[]) | undefined;
	readonly fields: Schema.Struct<TFields>;
	readonly initialValues: Encoded<TFields>;
	readonly persistedDraft?: PersistedDraftConfig | undefined;
	readonly runtime: Atom.AtomRuntime<Services<TFields, R>, TRuntimeError>;
	// The submitter lets a save place a rejection on one of the form's fields.
	readonly save: (values: Decoded<TFields>, submitter: Submitter<Name<TFields>>) => Effect.Effect<A, E | FieldFailure, AtomServices<R>>;
	readonly savedValues?: (value: A) => Encoded<TFields>;
}

export interface Submission<TFields extends Fields, A, E, TRuntimeError> {
	readonly form: Form<TFields, A, E | FieldFailure, TRuntimeError>;
	// What the latest press sent: as the schema read it, and as it was typed.
	readonly sent: () => { readonly typed: Encoded<TFields>; readonly values: Decoded<TFields> } | undefined;
}

export function submission<TFields extends Fields, A, E, R, TRuntimeError>(
	config: SubmissionConfig<TFields, A, E, R, TRuntimeError>,
): Submission<TFields, A, E, TRuntimeError> {
	const { attachments = () => [], fields, initialValues, runtime, save } = config;
	let sent: ReturnType<Submission<TFields, A, E, TRuntimeError>["sent"]>;
	const currentForm: Form<TFields, A, E | FieldFailure, TRuntimeError> = form(fields, {
		initialValues,
		onSubmit: (values, submitter, snapshot) => {
			sent = { typed: snapshot, values };
			const removals = attachments().map((list) => list.sending());
			return save(values, submitter).pipe(
				Effect.tap(() =>
					Effect.sync(() => {
						for (const removeSent of removals) {
							removeSent();
						}
					}),
				),
				Effect.withSpan("ui.submit", { root: true }),
			);
		},
		persistedDraft: config.persistedDraft,
		...(config.savedValues === undefined ? {} : { savedValues: config.savedValues }),
		runtime,
	});
	function revert() {
		currentForm.revert();
		for (const list of attachments()) {
			list.clear();
		}
	}
	return { form: { ...currentForm, revert }, sent: () => sent };
}
