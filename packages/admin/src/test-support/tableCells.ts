// What each cell of a row shows, by the name of its column. A cell without a value reads "—" however a table draws that.
export function tableCells(row: Element): Readonly<Record<string, string>> {
	return Object.fromEntries(
		[...row.querySelectorAll<HTMLElement>("th, td")].map((cell) => {
			const label = cell.dataset.name ?? cell.querySelector(":scope > span")?.textContent ?? "";
			const value = cell.dataset.name === undefined ? cell.querySelector(":scope > div") : cell;
			return [label, cell.matches(".table-missing") ? "—" : (value?.textContent ?? "")];
		}),
	);
}
