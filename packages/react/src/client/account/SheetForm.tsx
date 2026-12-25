import { Cause, Option } from "effect";
import type { ReactNode } from "react";
import { FieldFailure, Invalid } from "@shivaedev/form/shape.ts";
import type { SaveState } from "#client/saveState.ts";
import { useFailureLayout } from "#client/useFailureLayout.ts";

const LOOKS = {
	destructive: "border-destructive text-destructive border",
	primary: "bg-primary text-primary-foreground",
};

interface SheetFormProps {
	readonly attempt: Pick<SaveState<unknown>, "cause" | "save" | "saving">;
	readonly children?: ReactNode;
	readonly label: string;
	readonly look?: keyof typeof LOOKS;
	readonly savingLabel: string;
}

export function SheetForm({ attempt, children, label, look = "primary", savingLabel }: SheetFormProps) {
	const words = attempt.saving ? savingLabel : label;
	return (
		<form aria-busy={attempt.saving} className="grid gap-4" noValidate onSubmit={attempt.save}>
			{children}
			<Failure cause={attempt.cause} />
			<button
				className={`min-h-11 cursor-pointer rounded-md px-4 font-medium disabled:cursor-default disabled:opacity-50 ${LOOKS[look]}`}
				disabled={attempt.saving}
				type="submit"
			>
				{words}
			</button>
		</form>
	);
}

function onField(cause: Cause.Cause<unknown>): boolean {
	return Option.exists(Cause.findErrorOption(cause), (error) => error instanceof FieldFailure || error instanceof Invalid);
}

function Failure({ cause }: { readonly cause: Option.Option<Cause.Cause<unknown>> }) {
	const layoutOf = useFailureLayout();
	if (Option.isNone(cause) || onField(cause.value)) {
		return null;
	}
	return (
		<p className="text-destructive text-sm" role="alert">
			{layoutOf({ cause: cause.value, retry: undefined, retrying: false }).message}
		</p>
	);
}
