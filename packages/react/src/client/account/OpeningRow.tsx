import type { ReactNode } from "react";
import { Row } from "#client/account/Rows.tsx";
import { useSheet } from "#client/account/useSheet.ts";

interface OpeningRowProps {
	readonly detail?: string | undefined;
	readonly label: string;
	readonly name?: string;
	readonly sheet: (onClose: () => void) => ReactNode;
}

export function OpeningRow({ detail, label, name = label, sheet }: OpeningRowProps) {
	const [open, setOpen] = useSheet(name);
	return (
		<>
			<Row detail={detail} label={label} onPress={() => setOpen(true)} />
			<Shown open={open}>{() => sheet(() => setOpen(false))}</Shown>
		</>
	);
}

function Shown({ children, open }: { readonly children: () => ReactNode; readonly open: boolean }) {
	if (!open) {
		return null;
	}
	return children();
}
