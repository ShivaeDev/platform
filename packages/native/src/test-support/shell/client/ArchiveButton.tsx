import { useState } from "react";

function Notice({ shown }: { readonly shown: boolean }) {
	if (!shown) {
		return null;
	}
	return <div aria-label="The note is archived" aria-modal="false" role="alertdialog" />;
}

export function ArchiveButton() {
	const [archived, setArchived] = useState(false);
	return (
		<>
			<button onClick={() => setArchived(true)} type="button">
				Archive
			</button>
			<Notice shown={archived} />
		</>
	);
}
