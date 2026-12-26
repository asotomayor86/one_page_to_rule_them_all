package family.gamehub.tv;

import android.annotation.TargetApi;
import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** Abre el modo tele del hub (/tv) a pantalla completa. Todo lo demás es la web. */
public class PantallaActivity extends Activity {
    private static final String DOMINIO = "gamehub.family";
    private static final String INICIO = "https://" + DOMINIO + "/tv/";
    private static final long REINTENTO_MS = 5000;

    private final Handler reloj = new Handler(Looper.getMainLooper());
    private final Runnable reintentar = new Runnable() {
        @Override
        public void run() {
            if (web != null) web.loadUrl(INICIO);
        }
    };
    private WebView web;
    private long ultimoAtras;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        // Con el móvil de ratón nadie toca el mando: sin esto saltaría el salvapantallas.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        crear();
    }

    private void crear() {
        web = new WebView(this);
        web.setBackgroundColor(0xFF0A0716);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        // La música de los juegos se pone desde el móvil, sin pulsar en la tele.
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " GameHubTV/1");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Cliente());
        setContentView(web);
        web.requestFocus();
        web.loadUrl(INICIO);
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (!foco) return;
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    /** Atrás retrocede en el hub; en la primera página, dos veces para salir. */
    @Override
    public boolean onKeyDown(int tecla, KeyEvent e) {
        if (tecla != KeyEvent.KEYCODE_BACK) return super.onKeyDown(tecla, e);
        if (web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        long ahora = SystemClock.elapsedRealtime();
        if (ahora - ultimoAtras < 2500) finish();
        else Toast.makeText(this, "Pulsa Atrás otra vez para salir", Toast.LENGTH_SHORT).show();
        ultimoAtras = ahora;
        return true;
    }

    @Override
    protected void onPause() {
        CookieManager.getInstance().flush(); // conserva la sesión iniciada
        if (web != null) web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        reloj.removeCallbacksAndMessages(null);
        if (web != null) web.destroy();
        web = null;
        super.onDestroy();
    }

    private final class Cliente extends WebViewClient {
        /** Nada de salir del hub: la app no tiene barra de direcciones para volver. */
        @Override
        @TargetApi(24)
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return fuera(r.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return fuera(Uri.parse(url));
        }

        private boolean fuera(Uri u) {
            String host = u.getHost();
            boolean propio = "https".equals(u.getScheme()) && host != null
                    && (host.equals(DOMINIO) || host.endsWith("." + DOMINIO));
            return !propio;
        }

        @Override
        @TargetApi(23)
        public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) sinConexion(v);
        }

        @Override
        public void onReceivedError(WebView v, int codigo, String texto, String url) {
            sinConexion(v);
        }

        private void sinConexion(WebView v) {
            v.loadDataWithBaseURL(null,
                    "<body style='margin:0;height:100vh;display:grid;place-items:center;"
                            + "background:#0a0716;color:#f4f1fb;font:28px sans-serif;text-align:center'>"
                            + "<div><h1 style='font-size:44px;margin:0 0 16px'>Sin conexión con GameHub</h1>"
                            + "Comprueba la wifi del Fire TV. Lo intento otra vez en unos segundos.</div>",
                    "text/html", "utf-8", null);
            reloj.removeCallbacks(reintentar);
            reloj.postDelayed(reintentar, REINTENTO_MS);
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            // Tras un corte, la página de aviso no debe quedar detrás de Atrás.
            if (INICIO.equals(url)) v.clearHistory();
        }

        /** Si el sistema cierra la web por falta de memoria, se vuelve a abrir. */
        @Override
        @TargetApi(26)
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            v.destroy();
            web = null;
            if (!isFinishing()) crear();
            return true;
        }
    }
}
