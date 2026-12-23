import { Pager, type PagerProps } from "#client/Pager.tsx";

export function JobPagination(pages: PagerProps<string>) {
	return (
		<div className="flex flex-wrap items-center gap-3">
			<Pager {...pages} nextLabel="Next" previousLabel="Previous">
				<span className="text-sm">Page {pages.cursors.length + 1}</span>
			</Pager>
		</div>
	);
}
