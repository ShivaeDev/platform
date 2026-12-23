// An id of Xcode's own length that no object of Capacitor's project has.
export function objectId(owner: number, number: number): string {
	return `A1C0DE00000000000000${String(owner).padStart(2, "0")}${String(number).padStart(2, "0")}`;
}
