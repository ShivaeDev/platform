import { useId } from "react";
import { Beside } from "#client/account/Rows.tsx";

export interface SwitchRowProps {
	readonly busy?: boolean;
	readonly detail?: string | undefined;
	readonly label: string;
	readonly on: boolean;
	readonly onTurn: (on: boolean) => void;
}

export function SwitchRow({ busy = false, detail, label, on, onTurn }: SwitchRowProps) {
	const id = useId();
	return (
		<button
			aria-checked={on}
			aria-describedby={id}
			aria-label={label}
			className="group hover:bg-muted/60 flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left focus-visible:-outline-offset-2 disabled:cursor-default"
			disabled={busy}
			onClick={() => onTurn(!on)}
			role="switch"
			type="button"
		>
			<span className="flex min-w-0 flex-1 flex-col">
				<span aria-hidden className="font-medium">
					{label}
				</span>
				<span className="flex" id={id}>
					<Beside className="text-sm wrap-anywhere">{detail}</Beside>
				</span>
			</span>
			<span
				aria-hidden
				className="bg-muted-foreground/40 group-aria-checked:bg-primary flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors"
			>
				<span className="bg-background size-5 rounded-full transition-transform group-aria-checked:translate-x-4" />
			</span>
		</button>
	);
}
