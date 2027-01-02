import type { Push } from "#Push.ts";
import { lookIcon, lookPicture } from "#projects/push/lookFile.ts";
import { quoted } from "#projects/push/quoted.ts";

function iconCases(looks: NonNullable<Push["looks"]>): string {
	return Object.entries(looks)
		.map(
			([name, { color }]) =>
				`            case ${quoted(name)}:\n                notice.setColor(0xff${color.slice(1)}).setSmallIcon(R.drawable.${lookIcon(name)});\n                break;\n`,
		)
		.join("");
}

function pictureCases(looks: NonNullable<Push["looks"]>): string {
	return Object.entries(looks)
		.flatMap(([look, { pictures }]) =>
			Object.keys(pictures).map(
				(picture) => `            case ${quoted(`${look}/${picture}`)}:\n                return R.drawable.${lookPicture(look, picture)};\n`,
			),
		)
		.join("");
}

export function javaLooks(id: string, { looks = {} }: Push): string {
	return `package ${id};

import android.content.Context;
import android.graphics.drawable.Icon;
import androidx.core.app.NotificationCompat;

final class PushLooks {
    private PushLooks() {}

    static void dress(Context context, NotificationCompat.Builder notice, PushMessage message) {
        if (message.look == null) {
            return;
        }
        switch (message.look) {
${iconCases(looks)}            default:
                break;
        }
        int picture = picture(message.look + "/" + message.lookPicture);
        if (picture != 0) {
            notice.setLargeIcon(Icon.createWithResource(context, picture));
        }
    }

    private static int picture(String name) {
        switch (name) {
${pictureCases(looks)}            default:
                return 0;
        }
    }
}
`;
}
