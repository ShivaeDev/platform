import { Link } from "@tanstack/react-router";
import { createColumnHelper } from "@tanstack/react-table";
import { Badge } from "#client/ui/badge.tsx";
import { Button } from "#client/ui/button.tsx";
import { DataTable, type DataTableFeatures } from "#modules/notes/client/DataTable.tsx";
import type { Note } from "#modules/notes/model.ts";

type SavedNote = typeof Note.Type;

const columnHelper = createColumnHelper<DataTableFeatures, SavedNote>();

const columns = columnHelper.columns([
	columnHelper.accessor("title", {
		cell: ({ row }) => (
			<Link className="wrap-break-word underline" params={{ noteId: row.original.id }} to="/notes/$noteId">
				{row.original.title}
			</Link>
		),
		header: ({ column }) => (
			<Button onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} variant="ghost">
				Title
			</Button>
		),
	}),
	columnHelper.accessor("wordCount", {
		cell: ({ row }) => <WordCount count={row.original.wordCount} />,
		header: "Words",
	}),
]);

export function NotesTable({ notes }: { readonly notes: readonly SavedNote[] }) {
	return <DataTable aria-label="Saved notes" columns={columns} data={notes} />;
}

function WordCount({ count }: { readonly count: number | null }) {
	const label = count === null ? "Counting words…" : `${count} ${count === 1 ? "word" : "words"}`;
	return <Badge variant="secondary">{label}</Badge>;
}
