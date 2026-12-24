import type { ComponentType } from "react";

export interface SharePictureProps {
	readonly description?: string | undefined;
	readonly title: string;
}

export interface SharedWords {
	readonly description?: string | undefined;
	readonly picture?: ComponentType<SharePictureProps> | undefined;
	readonly title?: string | undefined;
}
