package __PKG__;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingRequest;
import com.google.android.gms.location.LocationServices;

/* Auto attendance — campus geofence. JS: nativePromise("AttGeofence", method, opts).
   Campus me aate hi (class window ke dauran) phone khud "Welcome" notification dikhata hai — app band ho tab bhi. */
@CapacitorPlugin(
    name = "AttGeofence",
    permissions = {
        @Permission(strings = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, alias = "loc"),
        @Permission(strings = {Manifest.permission.ACCESS_BACKGROUND_LOCATION}, alias = "bg")
    }
)
public class AttGeofencePlugin extends Plugin {

    private boolean fineGranted() {
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    private boolean bgGranted() {
        if (Build.VERSION.SDK_INT < 29) return fineGranted();
        return ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_BACKGROUND_LOCATION) == android.content.pm.PackageManager.PERMISSION_GRANTED;
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("fine", fineGranted());
        r.put("bg", bgGranted());
        r.put("notif", NotificationManagerCompat.from(getContext()).areNotificationsEnabled());
        r.put("registered", AttGeo.prefs(getContext()).getBoolean("on", false));
        call.resolve(r);
    }

    @PluginMethod
    public void requestLocation(PluginCall call) {
        if (fineGranted()) { call.resolve(); return; }
        requestPermissionForAlias("loc", call, "permDone");
    }

    @PluginMethod
    public void requestBackground(PluginCall call) {
        if (bgGranted()) { call.resolve(); return; }
        requestPermissionForAlias("bg", call, "permDone");
    }

    @PermissionCallback
    private void permDone(PluginCall call) {
        call.resolve();
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("settings nahi khuli");
        }
    }

    @PluginMethod
    public void setup(PluginCall call) {
        Double lat = call.getDouble("lat");
        Double lng = call.getDouble("lng");
        Integer radius = call.getInt("radiusM", 150);
        if (lat == null || lng == null || (lat == 0.0 && lng == 0.0)) { call.reject("campus location set nahi"); return; }
        JSArray windows = call.getArray("windows");
        SharedPreferences.Editor ed = AttGeo.prefs(getContext()).edit();
        ed.putBoolean("on", true);
        ed.putString("lat", String.valueOf(lat));
        ed.putString("lng", String.valueOf(lng));
        ed.putInt("radius", radius == null ? 150 : radius);
        ed.putString("title", call.getString("title", ""));
        ed.putString("body", call.getString("body", ""));
        ed.putString("idle", call.getString("idle", ""));
        ed.putString("windows", windows == null ? "[]" : windows.toString());
        ed.apply();
        try {
            boolean ok = AttGeo.register(getContext());
            JSObject r = new JSObject();
            r.put("registered", ok);
            call.resolve(r);
        } catch (Exception e) {
            call.reject("geofence register nahi hua: " + e.getMessage());
        }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        try { AttGeo.unregister(getContext()); } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void markDone(PluginCall call) {
        JSArray a = call.getArray("sids");
        if (a != null) {
            SharedPreferences.Editor ed = AttGeo.prefs(getContext()).edit();
            for (int i = 0; i < a.length(); i++) {
                try { ed.putBoolean("done_" + a.getString(i), true); } catch (Exception ignored) { }
            }
            ed.apply();
        }
        call.resolve();
    }

    /* App notification tap se (band ho kar) khuli ho to ek baar true */
    @PluginMethod
    public void consumeLaunch(PluginCall call) {
        JSObject r = new JSObject();
        boolean tap = false;
        Activity act = getActivity();
        if (act != null && act.getIntent() != null && act.getIntent().hasExtra("att_action")) {
            tap = true;
            act.getIntent().removeExtra("att_action");
        }
        r.put("tap", tap);
        call.resolve(r);
    }

    /* App chalu/background me thi aur notification tap hua */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (intent != null && intent.hasExtra("att_action")) {
            intent.removeExtra("att_action");
            notifyListeners("attendanceTap", new JSObject(), true);
        }
    }
}

/* Shared helpers (plugin + receiver) */
final class AttGeo {
    static final String PREFS = "att_geo";
    static final String GEO_ID = "campus";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static PendingIntent geoIntent(Context c) {
        Intent i = new Intent(c, AttGeofenceReceiver.class);
        i.setAction("__PKG__.ATT_GEOFENCE");
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 31) flags |= PendingIntent.FLAG_MUTABLE;   /* Geofencing API isme extras jodti hai */
        return PendingIntent.getBroadcast(c, 4101, i, flags);
    }

    @SuppressLint("MissingPermission")
    static boolean register(Context c) {
        SharedPreferences p = prefs(c);
        if (!p.getBoolean("on", false)) return false;
        if (ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
        double lat, lng;
        try {
            lat = Double.parseDouble(p.getString("lat", "0"));
            lng = Double.parseDouble(p.getString("lng", "0"));
        } catch (Exception e) {
            return false;
        }
        float radius = Math.max(100, p.getInt("radius", 150));   /* 100 m se kam par geofence bharosemand nahi */
        Geofence g = new Geofence.Builder()
            .setRequestId(GEO_ID)
            .setCircularRegion(lat, lng, radius)
            .setExpirationDuration(Geofence.NEVER_EXPIRE)
            .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER | Geofence.GEOFENCE_TRANSITION_EXIT)
            .build();
        GeofencingRequest req = new GeofencingRequest.Builder()
            .setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER)
            .addGeofence(g)
            .build();
        LocationServices.getGeofencingClient(c).addGeofences(req, geoIntent(c));
        return true;
    }

    static void unregister(Context c) {
        try { LocationServices.getGeofencingClient(c).removeGeofences(geoIntent(c)); } catch (Exception ignored) { }
        prefs(c).edit().clear().apply();
    }
}
