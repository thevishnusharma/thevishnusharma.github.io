package __PKG__;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingEvent;

import org.json.JSONArray;
import org.json.JSONObject;

/* Geofence transition / boot / alarm — teeno yahin. Notification phone khud dikhata hai (internet ya app khula hona zaroori nahi). */
public class AttGeofenceReceiver extends BroadcastReceiver {
    static final String ACTION_ALARM = "__PKG__.ATT_WINDOW_ALARM";
    static final String CHANNEL = "snap_attendance";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            String action = intent == null ? null : intent.getAction();
            if (action == null) return;
            if (Intent.ACTION_BOOT_COMPLETED.equals(action)) {   /* reboot par geofence mit jate hain */
                AttGeo.prefs(ctx).edit().putBoolean("inside", false).apply();
                AttGeo.register(ctx);
                return;
            }
            SharedPreferences p = AttGeo.prefs(ctx);
            if (!p.getBoolean("on", false)) return;
            if (ACTION_ALARM.equals(action)) {
                /* Window abhi khuli: student pehle se campus ke andar ho sakta hai (ENTER pehle ho chuka). Geofence dobara register karne se
                   Google ENTER phir bhejta hai agar phone andar hai — isi se notification aati hai. Backup: inside flag. */
                AttGeo.register(ctx);
                evaluate(ctx, p, p.getBoolean("inside", false));
                return;
            }
            GeofencingEvent ev = GeofencingEvent.fromIntent(intent);
            if (ev == null || ev.hasError()) return;
            int t = ev.getGeofenceTransition();
            if (t == Geofence.GEOFENCE_TRANSITION_ENTER) {
                p.edit().putBoolean("inside", true).apply();
                evaluate(ctx, p, true);
            } else if (t == Geofence.GEOFENCE_TRANSITION_EXIT) {
                p.edit().putBoolean("inside", false).apply();
            }
        } catch (Exception ignored) {
            /* receiver kabhi crash nahi hona chahiye */
        }
    }

    /* Student campus me hai: khuli window ho to abhi notification, thodi der me khulne wali ho to us samay ke liye alarm */
    private void evaluate(Context ctx, SharedPreferences p, boolean notify) throws Exception {
        long now = System.currentTimeMillis();
        JSONArray arr = new JSONArray(p.getString("windows", "[]"));
        StringBuilder names = new StringBuilder();
        int open = 0;
        long soon = Long.MAX_VALUE;
        java.util.ArrayList<String> openSids = new java.util.ArrayList<String>();
        for (int i = 0; i < arr.length(); i++) {
            JSONObject w = arr.getJSONObject(i);
            long o = w.optLong("openMs"), c = w.optLong("closeMs");
            String sid = w.optString("sid");
            if (p.getBoolean("done_" + sid, false) || p.getBoolean("notified_" + sid, false)) continue;
            if (now >= o && now <= c) {
                if (open == 0) names.append(w.optString("title", "Class"));
                open++;
                openSids.add(sid);
            } else if (o > now && o - now <= 360L * 60000L && o < soon) {
                soon = o;   /* agli class ki window (6 ghante ke andar) */
            }
        }
        if (notify && open > 0) {
            String cls = names.toString() + (open > 1 ? " aur " + (open - 1) + " aur" : "");
            if (show(ctx, p.getString("title", "Welcome"), p.getString("body", "").replace("{class}", cls), true)) {
                SharedPreferences.Editor ed = p.edit();   /* sirf notification sach me dikhne par "ho gaya" mark karte hain */
                for (String sd : openSids) ed.putBoolean("notified_" + sd, true);
                ed.putLong("lastWelcome", now);
                ed.apply();
            }
        } else if (notify) {
            /* Koi window khuli nahi: phir bhi campus me aate hi swagat (3 ghante me ek baar, taaki baar-baar na bajen) */
            String idle = p.getString("idle", "");
            if (idle.length() > 0 && now - p.getLong("lastWelcome", 0L) >= 3L * 3600000L
                && show(ctx, p.getString("title", "Welcome"), idle, false)) {
                p.edit().putLong("lastWelcome", now).apply();
            }
        }
        if (soon != Long.MAX_VALUE) schedule(ctx, soon);   /* campus me rukne par agli class ke liye bhi reminder */
    }

    private void schedule(Context ctx, long at) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(ctx, AttGeofenceReceiver.class);
        i.setAction(ACTION_ALARM);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 4102, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else am.set(AlarmManager.RTC_WAKEUP, at, pi);
    }

    private boolean show(Context ctx, String title, String body, boolean scan) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Attendance", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Campus me aate hi attendance reminder");
            nm.createNotificationChannel(ch);
        }
        if (!NotificationManagerCompat.from(ctx).areNotificationsEnabled()) return false;
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch == null) return false;
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (scan) launch.putExtra("att_action", "scan");
        PendingIntent tap = PendingIntent.getActivity(ctx, 4103, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        int icon = ctx.getResources().getIdentifier("ic_stat_attendance", "drawable", ctx.getPackageName());
        if (icon == 0) icon = android.R.drawable.ic_dialog_info;
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CHANNEL)
            .setSmallIcon(icon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(tap)
            .addAction(0, "Attendance lagayein", tap);
        try {
            nm.notify(4104, b.build());
            return true;
        } catch (SecurityException ignored) {
            return false;
        }
    }
}
