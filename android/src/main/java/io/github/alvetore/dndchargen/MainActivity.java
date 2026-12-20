package io.github.alvetore.dndchargen;

import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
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
import java.util.Base64;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends ComponentActivity {
    private static final String ORIGIN = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN;
    private static final String HOME = ORIGIN + "/assets/index.html";
    private static final int MAX_PDF_BYTES = 8 * 1024 * 1024;
    private final ExecutorService writer = Executors.newSingleThreadExecutor();
    private WebView web;
    private ValueCallback<Uri[]> selectedFile;
    private byte[] pendingJson;
    private byte[] pendingPdf;

    private final ActivityResultLauncher<String[]> openDocument =
        registerForActivityResult(new ActivityResultContracts.OpenDocument(), uri -> {
            ValueCallback<Uri[]> callback = selectedFile;
            selectedFile = null;
            if (callback != null) {
                callback.onReceiveValue(isDocument(uri) ? new Uri[]{uri} : null);
            }
        });

    private final ActivityResultLauncher<String> saveJson =
        registerForActivityResult(new ActivityResultContracts.CreateDocument("application/json"), uri -> {
            byte[] json = pendingJson;
            pendingJson = null;
            writeDocument(uri, json, "JSON");
        });

    private final ActivityResultLauncher<String> savePdf =
        registerForActivityResult(new ActivityResultContracts.CreateDocument("application/pdf"), uri -> {
            byte[] pdf = pendingPdf;
            pendingPdf = null;
            writeDocument(uri, pdf, "PDF");
        });

    private void writeDocument(Uri uri, byte[] bytes, String format) {
        if (uri == null) return;
        if (!isDocument(uri) || bytes == null) {
            notifyUser("Не удалось сохранить файл. Повторите экспорт.");
            return;
        }
        writer.execute(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException();
                out.write(bytes);
            } catch (IOException | RuntimeException error) {
                notifyUser("Не удалось записать " + format + ". Выберите другую папку.");
                return;
            }
            notifyUser(format + " сохранён");
        });
    }

    private static byte[] decodePdf(String encoded) {
        if (encoded.length() > 4 * ((MAX_PDF_BYTES + 2) / 3)) return null;
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(encoded);
        } catch (IllegalArgumentException invalidBase64) {
            return null;
        }
        if (bytes.length < 8 || bytes.length > MAX_PDF_BYTES ||
                bytes[0] != '%' || bytes[1] != 'P' || bytes[2] != 'D' || bytes[3] != 'F' || bytes[4] != '-' ||
                (bytes[5] != '1' && bytes[5] != '2') || bytes[6] != '.' || bytes[7] < '0' || bytes[7] > '9') {
            return null;
        }
        return bytes;
    }

    private static boolean isDocument(Uri uri) {
        return uri != null && "content".equals(uri.getScheme());
    }

    private void printPdf(String name, byte[] pdf, int pages) {
        PrintManager manager = getSystemService(PrintManager.class);
        if (manager == null) {
            notifyUser("Служба печати недоступна. Сохраните PDF и откройте его в другой программе.");
            return;
        }
        PrintDocumentInfo info = new PrintDocumentInfo.Builder(name)
            .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
            .setPageCount(pages).build();
        PrintDocumentAdapter adapter = new PrintDocumentAdapter() {
            @Override public void onLayout(PrintAttributes oldAttributes, PrintAttributes newAttributes,
                    CancellationSignal signal, LayoutResultCallback callback, Bundle extras) {
                if (signal.isCanceled()) callback.onLayoutCancelled();
                else callback.onLayoutFinished(info, false);
            }

            @Override public void onWrite(PageRange[] ranges, ParcelFileDescriptor destination,
                    CancellationSignal signal, WriteResultCallback callback) {
                // The PDF has a fixed layout. Give the spooler the full document so
                // it can apply the selected page ranges without reflowing the sheet.
                writer.execute(() -> {
                    try (OutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(destination)) {
                        for (int i = 0; i < pdf.length && !signal.isCanceled(); i += 65536) {
                            out.write(pdf, i, Math.min(65536, pdf.length - i));
                        }
                    } catch (IOException | RuntimeException error) {
                        if (signal.isCanceled()) callback.onWriteCancelled();
                        else callback.onWriteFailed("Не удалось передать PDF на печать.");
                        return;
                    }
                    if (signal.isCanceled()) callback.onWriteCancelled();
                    else callback.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
                });
            }
        };
        PrintAttributes attributes = new PrintAttributes.Builder()
            .setMediaSize(PrintAttributes.MediaSize.NA_LETTER).build();
        try {
            if (manager.print(name, adapter, attributes) != null) return;
        } catch (ActivityNotFoundException | SecurityException | IllegalStateException unavailable) {
            // Some devices provide the service but disable the system print UI.
        }
        notifyUser("Не удалось открыть печать. Сохраните PDF и откройте его в другой программе.");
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
                try {
                    openDocument.launch(documentTypes(params.getAcceptTypes()));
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

    private static String[] documentTypes(String[] accepted) {
        boolean pdf = false;
        for (String group : accepted) {
            for (String part : group.split(",")) {
                String type = part.trim();
                if (type.startsWith("image/")) return new String[]{"image/jpeg","image/png","image/webp"};
                if ("application/pdf".equalsIgnoreCase(type) || ".pdf".equalsIgnoreCase(type)) pdf = true;
            }
        }
        // Android document providers can report .json as text or binary.
        return pdf ? new String[]{"application/pdf"} : new String[]{"*/*"};
    }

    private void handleCommand(String command) {
        if (command == null) return;
        if (command.length() > 12_000_000) {
            notifyUser("Слишком большой файл для экспорта.");
            return;
        }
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
        if (pendingJson != null || pendingPdf != null) return;
        try {
            JSONObject data = new JSONObject(command);
            String action = data.getString("action");
            boolean printing = "printPdf".equals(action);
            if (!"export".equals(action) && !"exportPdf".equals(action) && !printing) return;
            String name = data.getString("name").replaceAll("[/\\\\\\p{Cntrl}]", "-");
            if (printing || "exportPdf".equals(action)) {
                if (!name.endsWith(".pdf") || name.length() > 150 || name.length() <= 4) {
                    notifyUser("Не удалось создать PDF. Проверьте имя файла.");
                    return;
                }
                byte[] pdf = decodePdf(data.getString("base64"));
                if (pdf == null) {
                    notifyUser("Некорректный PDF или размер больше 8 МБ.");
                    return;
                }
                if (printing) {
                    int pages = data.optInt("pages");
                    if (pages < 1 || pages > 150) {
                        notifyUser("Не удалось определить число страниц для печати.");
                        return;
                    }
                    printPdf(name, pdf, pages);
                    return;
                }
                pendingPdf = pdf;
                savePdf.launch(name);
                return;
            }
            byte[] json = data.getString("json").getBytes(StandardCharsets.UTF_8);
            if (!name.endsWith(".json") || name.length() > 150 || json.length > 5_000_000) {
                notifyUser("Не удалось создать файл. Проверьте размер героя и имя.");
                return;
            }
            pendingJson = json;
            saveJson.launch(name);
        } catch (JSONException | ActivityNotFoundException | SecurityException error) {
            pendingJson = null;
            pendingPdf = null;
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
