import type { ReactNode } from "react";
import type { SaveState } from "#client/saveState.ts";
import { useFailureWords } from "#client/useFailureWords.ts";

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
		<form aria-busy={attempt.saving} className="grid gap-4" method="post" noValidate onSubmit={attempt.save}>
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

function Failure({ cause }: Pick<SheetFormProps["attempt"], "cause">) {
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
