package io.github.alvetore.dndchargen;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintManager;
import android.view.ViewGroup;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends ComponentActivity {
    private static final String ORIGIN = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String HOME = ORIGIN + "/assets/index.html";
    private final ExecutorService writer = Executors.newSingleThreadExecutor();
    private WebView web;
    private ValueCallback<Uri[]> selectedFile;
    private String pendingJson;

    private final ActivityResultLauncher<String[]> openDocument =
        registerForActivityResult(new ActivityResultContracts.OpenDocument(), uri -> {
            ValueCallback<Uri[]> callback = selectedFile;
            selectedFile = null;
            if (callback != null) {
                callback.onReceiveValue(isDocument(uri) ? new Uri[]{uri} : null);
            }
        });

    private final ActivityResultLauncher<String> saveDocument =
        registerForActivityResult(new ActivityResultContracts.CreateDocument("application/json"), uri -> {
            String json = pendingJson;
            pendingJson = null;
            if (uri == null) return;
            if (!isDocument(uri) || json == null) {
                notifyUser("Не удалось сохранить файл. Повторите экспорт.");
                return;
            }
            writer.execute(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(json.getBytes(StandardCharsets.UTF_8));
                } catch (IOException | RuntimeException error) {
                    notifyUser("Не удалось записать JSON. Выберите другую папку.");
                    return;
                }
                notifyUser("JSON сохранён");
            });
        });

    private static boolean isDocument(Uri uri) {
        return uri != null && "content".equals(uri.getScheme());
    }

    private void notifyUser(String message) {
        runOnUiThread(() -> Toast.makeText(getApplicationContext(), message, Toast.LENGTH_SHORT).show());
    }

    // ES modules from the APK only. Network, file and content URL loads are disabled.
    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(getColor(R.color.ink));
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, windowInsets) -> {
            Insets insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars()
                | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.ink));
        root.addView(web, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse local = loader.shouldInterceptRequest(request.getUrl());
                return local != null ? local : new WebResourceResponse("text/plain", "UTF-8", null);
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOME.equals(uri.toString())) return false;
                if (request.isForMainFrame() && "https".equals(uri.getScheme())
                        && !WebViewAssetLoader.DEFAULT_DOMAIN.equals(uri.getHost())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
                    } catch (ActivityNotFoundException unavailable) {
                        notifyUser("Для этой ссылки нужен браузер.");
                    }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (selectedFile != null) selectedFile.onReceiveValue(null);
                selectedFile = callback;
                boolean image = false;
                for (String type : params.getAcceptTypes()) {
                    if (type.startsWith("image/")) image = true;
                }
                try {
                    // Android document providers can report .json as text or binary.
                    openDocument.launch(image ? new String[]{"image/jpeg","image/png","image/webp"}
                        : new String[]{"*/*"});
                } catch (ActivityNotFoundException missing) {
                    selectedFile = null;
                    callback.onReceiveValue(null);
                    notifyUser("Системный выбор файла недоступен.");
                }
                return true;
            }
        });

        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "ForgeAndroid", Collections.singleton(ORIGIN),
                (view, message, origin, mainFrame, reply) -> {
                    if (mainFrame && HOME.equals(view.getUrl())) handleCommand(message.getData());
                });
        } else {
            new android.app.AlertDialog.Builder(this).setTitle(R.string.app_name)
                .setMessage("Для работы Кузницы обновите Android System WebView.")
                .setPositiveButton("Закрыть", (dialog, button) -> finish()).setCancelable(false).show();
            return;
        }
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                web.evaluateJavascript("window.forgeBack?.()", handled -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });
        web.loadUrl(HOME);
    }

    private void handleCommand(String command) {
        if (command == null || command.length() > 12_000_000) return;
        if ("print".equals(command)) {
            PrintManager manager = getSystemService(PrintManager.class);
            if (manager == null) {
                notifyUser("Служба печати недоступна.");
                return;
            }
            String label = getString(R.string.app_name);
            // Android draws the page margins using the WebView's background.
            web.setBackgroundColor(Color.WHITE);
            manager.print(label, web.createPrintDocumentAdapter(label), null);
            return;
        }
        if (pendingJson != null) return;
        try {
            JSONObject data = new JSONObject(command);
            if (!"export".equals(data.getString("action"))) return;
            String name = data.getString("name").replaceAll("[/\\\\\\p{Cntrl}]", "-");
            String json = data.getString("json");
            if (!name.endsWith(".json") || name.length() > 150 || json.getBytes(StandardCharsets.UTF_8).length > 5_000_000) {
                notifyUser("Не удалось создать файл. Проверьте размер героя и имя.");
                return;
            }
            pendingJson = json;
            saveDocument.launch(name);
        } catch (JSONException | ActivityNotFoundException error) {
            pendingJson = null;
            notifyUser("Не удалось начать экспорт.");
        }
    }

    @Override protected void onResume() {
        super.onResume();
        web.setBackgroundColor(getColor(R.color.ink));
    }

    @Override protected void onDestroy() {
        if (selectedFile != null) selectedFile.onReceiveValue(null);
        writer.shutdown();
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
