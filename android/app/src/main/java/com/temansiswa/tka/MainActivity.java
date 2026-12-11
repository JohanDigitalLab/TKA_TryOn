package com.temansiswa.tka;

import android.content.res.Configuration;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    private static final String APP_URL = "https://tka.temansiswa.com/m";
    private static final String OFFLINE_URL = "file:///android_asset/public/offline.html";
    private static final long MIN_SPLASH_MS = 2000L;
    private static final long MAX_SPLASH_MS = 8000L;

    private long splashShownAt;
    private boolean hideScheduled = false;
    private volatile boolean splashReady = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Gunakan satu splash screen bawaan (tanpa overlay kedua) agar ukuran logo tetap dan tidak di-resize.
        SplashScreen splashScreen = SplashScreen.installSplashScreen(this);
        splashShownAt = SystemClock.elapsedRealtime();
        splashScreen.setKeepOnScreenCondition(() -> !splashReady);
        splashScreen.setOnExitAnimationListener(provider -> provider.remove());

        registerPlugin(ExamSecurePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        boolean isNight =
            (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        WebView webView = getBridge().getWebView();
        webView.setBackgroundColor(isNight ? 0xFF0B1220 : 0xFFF8F7FF);

        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame() && !OFFLINE_URL.equals(request.getUrl().toString())) {
                    view.post(() -> view.loadUrl(OFFLINE_URL));
                }
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                scheduleSplashReady(view);
            }
        });

        // Hentikan load awal dari super.onCreate() agar melewati client di atas.
        webView.stopLoading();
        webView.loadUrl(APP_URL);
        // Batas aman agar splash tidak pernah macet pada koneksi sangat lambat.
        webView.postDelayed(() -> splashReady = true, MAX_SPLASH_MS);
    }

    private void scheduleSplashReady(WebView view) {
        if (splashReady || hideScheduled) return;
        hideScheduled = true;
        long elapsed = SystemClock.elapsedRealtime() - splashShownAt;
        long remaining = Math.max(0L, MIN_SPLASH_MS - elapsed);
        view.postDelayed(() -> splashReady = true, remaining);
    }
}
