import { pageLook } from "#client/pageLook.ts";

interface ProgramRowProps {
	readonly action: string;
	readonly detail: string;
	readonly disabled: boolean;
	readonly name: string;
	readonly onAction: () => void;
}

export function ProgramRow({ action, detail, disabled, name, onAction }: ProgramRowProps) {
	return (
		<li
			style={{
				alignItems: "center",
				borderBottom: "1px solid var(--border)",
				display: "flex",
				gap: "0.75rem",
				padding: "0.75rem 0",
			}}
		>
			<div style={{ flex: 1, minWidth: 0 }}>
				<bdi style={pageLook.name}>{name}</bdi>
				<span style={pageLook.muted}>{detail}</span>
			</div>
			<button aria-label={`${action} ${name}`} disabled={disabled} onClick={onAction} style={pageLook.button} type="button">
				{action}
			</button>
		</li>
	);
}
