export interface ButtonLook {
	readonly size?: "default" | "sm" | undefined;
	readonly variant?: "default" | "destructive" | "ghost" | "outline" | "secondary" | undefined;
}

export function buttonLook({ size = "default", variant = "default" }: ButtonLook) {
	return { "data-size": size, "data-variant": variant };
}
