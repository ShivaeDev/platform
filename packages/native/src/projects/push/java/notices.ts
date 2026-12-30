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

// A notification stands under the tag of its message, so a repeated delivery replaces it. A button that opens the app
// starts its activity directly, because Android 12 and later let no receiver do so.
export function javaNotices(app: NativeApp, { actions = {}, channel }: Push): string {
	return `package ${app.id};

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
    private static final String PLACEHOLDERS = "push";

    private PushNotices() {}

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }

    static void show(Context context, PushMessage message) {
        NotificationCompat.Builder notice = notice(context, message, message.title, message.body)
            .setOnlyAlertOnce(true);
        if (message.staysUntil > 0) {
            stay(notice, message);
        }
        switch (message.set == null ? "" : message.set) {
${buttonCases(actions)}            default:
                break;
        }
        draw(context, message.id, notice);
    }

    static void showPlaceholder(Context context, String tag, String title, String body) {
        Intent opens = opens(null).putExtra(TAG, tag);
        draw(context, tag, notice(context, channel(context, PLACEHOLDERS, ${quoted(channel)}), title, body, activity(context, tag, opens)));
    }

    // Shows what the host answered in place of the message, without a sound and without buttons, because the answer is given.
    static void replace(Context context, PushMessage message, String title, String body) {
        if (isShown(context, message)) {
            draw(context, message.id, notice(context, message, title, body).setSilent(true));
        }
    }

    static void remove(Context context, String tag) {
        manager(context).cancel(tag, 0);
    }

    // Each kind of news has a channel of its own, so the channel says which notifications are of the kind. Google keeps no order, so what was
    // sent after the withdrawal stands.
    static void withdraw(Context context, String kind, long until) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (kind.equals(shown.getNotification().getChannelId()) && shown.getNotification().when <= until) {
                remove(context, shown.getTag());
            }
        }
    }

    // A person may have swiped it away.
    private static boolean isShown(Context context, PushMessage message) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (message.id.equals(shown.getTag())) {
                return true;
            }
        }
        return false;
    }

    private static NotificationCompat.Builder notice(Context context, PushMessage message, String title, String body) {
        String channel = message.kind == null || message.label == null
            ? channel(context, PLACEHOLDERS, ${quoted(channel)})
            : channel(context, message.kind, message.label);
        return notice(context, channel, title, body, opens(context, message)).setWhen(message.sentAt);
    }

    private static NotificationCompat.Builder notice(Context context, String channel, String title, String body, PendingIntent opens) {
        return new NotificationCompat.Builder(context, channel)
            .setAutoCancel(true)
            .setContentIntent(opens)
            .setContentText(body)
            .setContentTitle(title)
            .setSmallIcon(R.drawable.push_mark)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body));
    }

    private static void stay(NotificationCompat.Builder notice, PushMessage message) {
        notice.setAutoCancel(false).setOngoing(true).setTimeoutAfter(Math.max(message.staysUntil - System.currentTimeMillis(), 1));
        // From Android 16 on, a phone may show a promoted notification beside its camera.
        if (message.chip != null) {
            notice.setRequestPromotedOngoing(true).setShortCriticalText(message.chip);
        }
    }

    private static String channel(Context context, String id, String name) {
        manager(context).createNotificationChannel(new NotificationChannel(id, name, NotificationManager.IMPORTANCE_HIGH));
        return id;
    }

    private static void draw(Context context, String tag, NotificationCompat.Builder notice) {
        manager(context).notify(tag, 0, notice.build());
    }

    // The tag tells the app which notification to take away once it is open, so one that stays goes without.
    private static PendingIntent opens(Context context, PushMessage message) {
        Intent intent = opens(message.route);
        return activity(context, message.id, message.staysUntil > 0 ? intent : intent.putExtra(TAG, message.id));
    }

    private static Intent opens(String route) {
        return route == null
            ? new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            : new Intent(Intent.ACTION_VIEW, Uri.parse(${quoted(pushLink(app, ""))} + route));
    }

    private static PendingIntent activity(Context context, String tag, Intent intent) {
        intent.setClass(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(context, tag.hashCode(), intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static void addButton(Context context, NotificationCompat.Builder notice, PushMessage message, String id, String title, boolean opens) {
        notice.addAction(0, title, opens ? opens(context, message) : PushAnswer.by(context, message, id));
    }
}
`;
}
