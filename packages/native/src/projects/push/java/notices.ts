import type { Push } from "#Push.ts";
import { quoted } from "#projects/push/quoted.ts";

function buttonCases(actions: NonNullable<Push["actions"]>): string {
	return Object.entries(actions)
		.map(([set, buttons]) => {
			const drawn = buttons.map(
				({ id, opens, reply, title }) =>
					`                addButton(context, notice, message, ${quoted(id)}, ${quoted(title)}, ${opens === true}, ${reply === undefined ? "null" : quoted(reply)});`,
			);
			return `            case ${quoted(set)}:\n${drawn.join("\n")}\n                break;\n`;
		})
		.join("");
}

// A notification stands under the tag of its message, so a repeated delivery replaces it.
export function javaNotices(id: string, { actions = {} }: Push): string {
	return `package ${id};

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.graphics.Bitmap;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import androidx.core.app.RemoteInput;
import org.json.JSONException;

final class PushNotices {
    private PushNotices() {}

    private static NotificationManager manager(Context context) {
        return context.getSystemService(NotificationManager.class);
    }

    static void show(Context context, PushMessage message) {
        draw(context, message.id, whole(context, message));
    }

    static void addPicture(Context context, PushMessage message, Bitmap picture) {
        if (isShown(context, message)) {
            NotificationCompat.BigPictureStyle style = new NotificationCompat.BigPictureStyle().bigPicture(picture).bigLargeIcon((Bitmap) null);
            draw(context, message.id, whole(context, message).setLargeIcon(picture).setStyle(style));
        }
    }

    // Android waits for an answer to a reply until the notification is drawn again.
    static void showAgain(Context context, PushMessage message) {
        if (isShown(context, message)) {
            show(context, message);
        }
    }

    private static NotificationCompat.Builder whole(Context context, PushMessage message) {
        NotificationCompat.Builder notice = notice(context, message, message.title, message.body)
            .setOnlyAlertOnce(true)
            .setSilent(message.silent);
        if (message.staysUntil > 0) {
            PushStanding.stay(notice, message);
        }
        switch (message.set == null ? "" : message.set) {
${buttonCases(actions)}            default:
                break;
        }
        return notice;
    }

    static void showPlaceholder(Context context, String tag, String title, String body) {
        draw(context, tag, notice(context, PushChannels.forPlaceholders(context), title, body, PushRoute.ofPlaceholder(context, tag)));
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

    // The channel says which notifications are of the kind. Google keeps no order, so what was
    // sent after the withdrawal stands.
    static void withdraw(Context context, String kind, long until) {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            if (PushChannels.isOf(shown.getNotification().getChannelId(), kind) && PushStanding.sentAt(shown.getNotification()) <= until) {
                remove(context, shown.getTag());
            }
        }
    }

    static void change(Context context, PushMessage message) throws JSONException {
        for (StatusBarNotification shown : manager(context).getActiveNotifications()) {
            Notification old = shown.getNotification();
            long endsAt = PushStanding.endsAt(old);
            if (endsAt > 0 && PushChannels.isOf(old.getChannelId(), message.kind) && PushStanding.sentAt(old) < message.sentAt) {
                draw(context, shown.getTag(), whole(context, message.inPlaceOf(shown.getTag(), endsAt)));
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
        NotificationCompat.Builder notice = notice(context, PushChannels.of(context, message), title, body, PushRoute.of(context, message));
        // Do Not Disturb lets reminders through where the person allows it.
        return message.isUrgent() ? notice.setWhen(message.sentAt).setCategory(NotificationCompat.CATEGORY_REMINDER) : notice.setWhen(message.sentAt);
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

    private static void draw(Context context, String tag, NotificationCompat.Builder notice) {
        manager(context).notify(tag, 0, notice.build());
    }

    private static void addButton(Context context, NotificationCompat.Builder notice, PushMessage message, String id, String title, boolean opens, String reply) {
        PendingIntent pressed = opens ? PushRoute.of(context, message) : PushAnswer.by(context, message, id, reply != null);
        NotificationCompat.Action.Builder action = new NotificationCompat.Action.Builder(0, title, pressed);
        notice.addAction(reply == null ? action.build() : action.addRemoteInput(new RemoteInput.Builder(PushAnswer.TEXT).setLabel(reply).build()).build());
    }
}
`;
}
