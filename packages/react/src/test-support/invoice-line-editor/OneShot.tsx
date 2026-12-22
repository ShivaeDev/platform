import { Option } from "effect";
import { useEffect, useState } from "react";
import { isConflict } from "@shivaedev/errors/taxonomy.ts";
import { useCreate } from "#client/create.ts";
import type { InvoiceLine, makeInvoiceLineServer } from "#test/invoice-line-editor/backend.ts";
import { InvoiceLineDraft, InvoiceLineForm, values } from "#test/invoice-line-editor/Screen.ts";

export function InvoiceLineOneShot({
	opening,
	server: { api },
	onSaved,
}: {
	readonly opening: InvoiceLine;
	readonly server: ReturnType<typeof makeInvoiceLineServer>;
	readonly onSaved: (line: InvoiceLine) => void;
}) {
	const [original] = useState(opening);
	const edit = useCreate(api.save, {
		failures: { InvoiceLineNotFound: "silent", Unavailable: "silent" },
		fields: InvoiceLineDraft,
		fixed: { expectedVersion: original.version, id: original.id },
		initialValues: values(original),
	});
	useEffect(() => {
		if (Option.isSome(edit.created)) {
			onSaved(edit.created.value);
		}
	}, [edit.created, onSaved]);
	const conflict = Option.isSome(edit.failure) && isConflict(edit.failure.value);
	return <InvoiceLineForm editor={edit} failureMessage={conflict ? "This line changed. Reopen it to use the latest version." : "Could not save"} />;
}

function Completed({ line }: { readonly line: InvoiceLine | undefined }) {
	if (line === undefined) {
		return null;
	}
	return (
		<output>
			Completed {line.id}: {line.name} / {line.quantity} (version {line.version})
		</output>
	);
}

export function OneShotScreen({ opening, server }: { readonly opening: InvoiceLine; readonly server: ReturnType<typeof makeInvoiceLineServer> }) {
	const [saved, setSaved] = useState<InvoiceLine>();
	return (
		<>
			<InvoiceLineOneShot onSaved={setSaved} opening={opening} server={server} />
			<Completed line={saved} />
		</>
	);
}
