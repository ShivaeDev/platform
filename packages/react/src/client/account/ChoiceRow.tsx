import { useId } from "react";
import { Beside } from "#client/account/Rows.tsx";

export interface ChoiceRowProps<TValue extends string> {
	readonly busy?: boolean;
	readonly detail?: string | undefined;
	readonly label: string;
	readonly onChoose: (value: TValue) => void;
	readonly options: readonly { readonly label: string; readonly value: TValue }[];
	readonly value: TValue;
}

export function ChoiceRow<TValue extends string>({ busy = false, detail, label, onChoose, options, value }: ChoiceRowProps<TValue>) {
	const id = useId();
	return (
		<label className="hover:bg-muted/60 flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-3">
			<span className="flex min-w-0 flex-1 flex-col">
				<span className="font-medium">{label}</span>
				<span className="flex" id={id}>
					<Beside className="text-sm wrap-anywhere">{detail}</Beside>
				</span>
			</span>
			<select
				aria-describedby={id}
				aria-label={label}
				className="text-muted-foreground shrink-0 cursor-pointer bg-transparent text-right disabled:cursor-default"
				disabled={busy}
				onChange={({ target }) => {
					const chosen = options[target.selectedIndex];
					if (chosen !== undefined) {
						onChoose(chosen.value);
					}
				}}
				value={value}
			>
				{options.map((option) => (
					<option key={option.value} value={option.value}>
						{option.label}
					</option>
				))}
			</select>
		</label>
	);
}
