package com.temansiswa.tka;

import android.content.res.Configuration;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.widget.ImageView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    private static final String APP_URL = "https://tka.temansiswa.com/m";
    private static final String OFFLINE_URL = "file:///android_asset/public/offline.html";
    private static final long MIN_SPLASH_MS = 2000L;
    private static final long MAX_SPLASH_MS = 8000L;

    private ImageView splashOverlay;
    private long splashShownAt;
    private boolean hideScheduled = false;
    private boolean splashHidden = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExamSecurePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        boolean isNight =
            (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        WebView webView = getBridge().getWebView();
        webView.setBackgroundColor(isNight ? 0xFF0B1220 : 0xFFF8F7FF);
        attachSplashOverlay(webView);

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
                scheduleHideSplash(view);
            }
        });

        // Hentikan load awal dari super.onCreate() agar melewati client di atas.
        webView.stopLoading();
        webView.loadUrl(APP_URL);
        // Batas aman agar splash tidak pernah macet pada koneksi sangat lambat.
        webView.postDelayed(this::hideSplash, MAX_SPLASH_MS);
    }

    private void attachSplashOverlay(WebView webView) {
        if (!(webView.getParent() instanceof ViewGroup parent)) return;
        splashShownAt = SystemClock.elapsedRealtime();
        splashOverlay = new ImageView(this);
        // R.drawable.splash otomatis memilih varian terang atau gelap (-night) sesuai mode sistem.
        splashOverlay.setImageResource(R.drawable.splash);
        splashOverlay.setScaleType(ImageView.ScaleType.CENTER_CROP);
        splashOverlay.setClickable(true);
        parent.addView(
            splashOverlay,
            new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );
    }

    private void scheduleHideSplash(WebView view) {
        if (splashHidden || hideScheduled) return;
        hideScheduled = true;
        long elapsed = SystemClock.elapsedRealtime() - splashShownAt;
        long remaining = Math.max(0L, MIN_SPLASH_MS - elapsed);
        view.postDelayed(this::hideSplash, remaining);
    }

    private void hideSplash() {
        if (splashHidden || splashOverlay == null) return;
        splashHidden = true;
        splashOverlay.animate().alpha(0f).setDuration(200).withEndAction(() -> splashOverlay.setVisibility(View.GONE)).start();
    }
}
