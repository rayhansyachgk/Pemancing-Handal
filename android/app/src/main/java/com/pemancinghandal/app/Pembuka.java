package com.pemancinghandal.app;

import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.Bundle;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Membuka website game lewat Chrome (Trusted Web Activity), layar penuh dan landscape. */
public class Pembuka extends LauncherActivity {
    @Override
    protected void onCreate(Bundle b) {
        // Android 8.0 menolak layar tembus pandang yang putarannya dikunci
        if (Build.VERSION.SDK_INT != Build.VERSION_CODES.O) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        super.onCreate(b);
    }
}
