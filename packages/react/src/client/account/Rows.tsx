import { type ReactNode, useId } from "react";

export function Rows({ children, title }: { readonly children: ReactNode; readonly title: string }) {
	const id = useId();
	return (
		<section aria-labelledby={id} className="flex min-w-0 flex-col gap-2">
			<h2 className="text-muted-foreground px-1 text-sm font-medium" id={id}>
				{title}
			</h2>
			{children}
		</section>
	);
}

export function RowGroup({ children }: { readonly children: ReactNode }) {
	return <div className="bg-card text-card-foreground divide-y overflow-hidden rounded-xl border">{children}</div>;
}

export function Note({ children }: { readonly children: ReactNode }) {
	return <div className="bg-card text-card-foreground rounded-xl border p-4 text-sm wrap-anywhere">{children}</div>;
}

interface RowProps {
	readonly busy?: boolean;
	readonly detail?: string | undefined;
	readonly label: string;
	readonly onPress: () => void;
	readonly value?: string;
}

// The label alone names the row, and what stands beside it describes it, so a screen reader hears "Email" before the address.
export function Row({ busy = false, detail, label, onPress, value }: RowProps) {
	const id = useId();
	return (
		<button
			aria-describedby={id}
			aria-label={label}
			className="hover:bg-muted/60 flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left focus-visible:-outline-offset-2 disabled:cursor-default"
			disabled={busy}
			onClick={onPress}
			type="button"
		>
			<span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3" id={id}>
				<span className="flex min-w-0 flex-col">
					<span aria-hidden className="font-medium">
						{label}
					</span>
					<Beside className="text-sm wrap-anywhere">{detail}</Beside>
				</span>
				<Beside className="text-xs">{value}</Beside>
			</span>
			<svg aria-hidden className="text-muted-foreground size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
				<path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
			</svg>
		</button>
	);
}

function Beside({ children, className }: { readonly children: string | undefined; readonly className: string }) {
	if (children === undefined) {
		return null;
	}
	return <span className={`text-muted-foreground ${className}`}>{children}</span>;
}
