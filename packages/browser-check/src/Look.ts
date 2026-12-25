export interface Size {
	readonly height: number;
	readonly name: string;
	readonly width: number;
}

export interface Look {
	readonly now: Date;
	readonly size: Size;
	readonly theme: "dark" | "light";
}
