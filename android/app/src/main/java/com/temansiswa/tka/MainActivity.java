package com.temansiswa.tka;

import android.os.Bundle;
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

    private ImageView splashOverlay;
    private boolean splashHidden = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExamSecurePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebView webView = getBridge().getWebView();
        webView.setBackgroundColor(0xFFF8F7FF);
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
                hideSplash();
            }
        });

        // Hentikan load awal dari super.onCreate() agar melewati client di atas.
        webView.stopLoading();
        webView.loadUrl(APP_URL);
        // Batas aman agar splash tidak pernah macet pada koneksi sangat lambat.
        webView.postDelayed(this::hideSplash, 8000);
    }

    private void attachSplashOverlay(WebView webView) {
        if (!(webView.getParent() instanceof ViewGroup parent)) return;
        splashOverlay = new ImageView(this);
        splashOverlay.setImageResource(R.drawable.splash);
        splashOverlay.setScaleType(ImageView.ScaleType.CENTER_CROP);
        splashOverlay.setClickable(true);
        parent.addView(
            splashOverlay,
            new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        );
    }

    private void hideSplash() {
        if (splashHidden || splashOverlay == null) return;
        splashHidden = true;
        splashOverlay.animate().alpha(0f).setDuration(200).withEndAction(() -> splashOverlay.setVisibility(View.GONE)).start();
    }
}
