package com.temansiswa.tka;

import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    private static final String APP_URL = "https://tka.temansiswa.com/m";
    private static final String OFFLINE_URL = "file:///android_asset/public/offline.html";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExamSecurePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebView webView = getBridge().getWebView();
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (request.isForMainFrame() && !OFFLINE_URL.equals(request.getUrl().toString())) {
                    view.post(() -> view.loadUrl(OFFLINE_URL));
                }
            }
        });

        // Hentikan load awal dari super.onCreate() agar melewati client di atas.
        webView.stopLoading();
        webView.loadUrl(APP_URL);
    }
}
