export interface ButtonLook {
	readonly size?: "default" | "lg" | "sm" | "xs" | undefined;
	readonly variant?: "default" | "destructive" | "ghost" | "link" | "outline" | "secondary" | undefined;
}

export function buttonLook({ size = "default", variant = "default" }: ButtonLook) {
	return { "data-size": size, "data-variant": variant };
}
