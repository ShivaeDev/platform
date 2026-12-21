import type { NativeApp } from "#NativeApp.ts";
import type { Push } from "#Push.ts";
import { quoted } from "#projects/push/quoted.ts";
import { pushLink } from "#pushLink.ts";

function buttonCases(actions: NonNullable<Push["actions"]>): string {
	return Object.entries(actions)
		.map(([set, buttons]) => {
			const drawn = buttons.map(
				({ id, opens, title }) => `                addButton(context, notice, message, ${quoted(id)}, ${quoted(title)}, ${opens === true});`,
			);
			return `            case ${quoted(set)}:\n${drawn.join("\n")}\n                break;\n`;
		})
		.join("");
}

// A notification stands under the tag of its message, so a repeated delivery replaces it, and one with the same collapse id too. A button that
// opens the app starts its activity directly, because Android 12 and later let no receiver do so.
export function javaNotices(app: NativeApp, { actions = {}, channel }: Push): string {
	return `package ${app.id};

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;

final class PushNotices {
    static final String TAG = "${app.id}.push.tag";
    private static final String CHANNEL = "push";
    private static final String MESSAGE = "${app.id}.push.message";

    private PushNotices() {}

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }

    static void show(Context context, PushMessage message) {
        NotificationCompat.Builder notice = notice(context, message.tag, message.title, message.body, message.route)
            .setOnlyAlertOnce(isShown(context, message));
        notice.getExtras().putString(MESSAGE, message.id);
        switch (message.set == null ? "" : message.set) {
${buttonCases(actions)}            default:
                break;
        }
        draw(context, message.tag, notice);
    }

    static void showPlaceholder(Context context, String tag, String title, String body) {
        draw(context, tag, notice(context, tag, title, body, null));
    }

    // Shows what the host answered in place of the message, without a sound and without buttons, because the answer is given.
    static void replace(Context context, PushMessage message, String title, String body) {
        if (isShown(context, message)) {
            draw(context, message.tag, notice(context, message.tag, title, body, message.route).setSilent(true));
        }
    }

    static void remove(Context context, PushMessage message) {
        if (isShown(context, message)) {
            remove(context, message.tag);
        }
    }

    static void remove(Context context, String tag) {
        manager(context).cancel(tag, 0);
    }

    // A newer message may have taken the place, and a person may have swiped this one away.
    private static boolean isShown(Context context, PushMessage message) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (message.tag.equals(shown.getTag()) && message.id.equals(shown.getNotification().extras.getString(MESSAGE))) {
                return true;
            }
        }
        return false;
    }

    private static NotificationCompat.Builder notice(Context context, String tag, String title, String body, String route) {
        return new NotificationCompat.Builder(context, CHANNEL)
            .setAutoCancel(true)
            .setContentIntent(opens(context, tag, route))
            .setContentText(body)
            .setContentTitle(title)
            .setSmallIcon(R.drawable.push_mark)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body));
    }

    private static void draw(Context context, String tag, NotificationCompat.Builder notice) {
        NotificationChannel channel = new NotificationChannel(CHANNEL, ${quoted(channel)}, NotificationManager.IMPORTANCE_HIGH);
        manager(context).createNotificationChannel(channel);
        Notification drawn = notice.build();
        manager(context).notify(tag, 0, drawn);
    }

    private static PendingIntent opens(Context context, String tag, String route) {
        Intent intent = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra(TAG, tag);
        if (route == null) {
            intent.setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        } else {
            intent.setAction(Intent.ACTION_VIEW).setData(Uri.parse(${quoted(pushLink(app, ""))} + route));
        }
        return PendingIntent.getActivity(context, tag.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void addButton(Context context, NotificationCompat.Builder notice, PushMessage message, String id, String title, boolean opens) {
        notice.addAction(0, title, opens ? opens(context, message.tag, message.route) : PushAnswer.by(context, message, id));
    }
}
`;
}
