// A device is a person, or one of a person's devices such as "alice's phone".
export function personOf(device: string) {
	return device.split("'")[0] ?? device;
}
