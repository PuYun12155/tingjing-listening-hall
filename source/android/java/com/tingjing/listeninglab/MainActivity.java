package com.tingjing.listeninglab;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.ViewGroup;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.OutputStream;

public class MainActivity extends Activity {
    private static final int REQUEST_FILE = 1001;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    private OutputStream saveStream;
    private Uri pendingUri;
    private String lastError = "";
    private String displayName = "";
    private long writtenBytes = 0;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(Color.rgb(10, 17, 19));
        window.setNavigationBarColor(Color.rgb(10, 17, 19));

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(10, 17, 19));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(10, 17, 19));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidApp");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return openExternal(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return openExternal(Uri.parse(url));
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(Intent.createChooser(intent, "选择听力音频"), REQUEST_FILE);
                    return true;
                } catch (Exception exception) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "无法打开文件选择器", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        webView.loadUrl("file:///android_asset/index.html");
    }

    private boolean openExternal(Uri uri) {
        if (uri == null) return false;
        String scheme = uri.getScheme();
        if ("http".equals(scheme) || "https".equals(scheme) || "mailto".equals(scheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception exception) {
                Toast.makeText(this, "没有可以打开此链接的应用", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        return false;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQUEST_FILE) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript("window.__androidBack ? window.__androidBack() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if ("true".equals(value)) return;
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    finish();
                }
            }
        });
    }

    @Override
    protected void onDestroy() {
        cancelPendingSave();
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidApp");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    public class AndroidBridge {
        @JavascriptInterface
        public boolean beginSave(String filename, String mime, long totalBytes) {
            cancelPendingSave();
            lastError = "";
            writtenBytes = 0;
            displayName = sanitizeFilename(filename);
            try {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, displayName);
                values.put(MediaStore.Downloads.MIME_TYPE, mime == null || mime.isEmpty() ? "audio/mpeg" : mime);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/听境");
                values.put(MediaStore.Downloads.IS_PENDING, 1);

                Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri == null) {
                    lastError = "系统没有返回可写入的文件位置";
                    return false;
                }
                OutputStream stream = getContentResolver().openOutputStream(uri, "w");
                if (stream == null) {
                    getContentResolver().delete(uri, null, null);
                    lastError = "无法打开输出文件";
                    return false;
                }
                pendingUri = uri;
                saveStream = stream;
                return true;
            } catch (Exception exception) {
                lastError = safeMessage(exception);
                cancelPendingSave();
                return false;
            }
        }

        @JavascriptInterface
        public boolean appendSaveChunk(String base64) {
            if (saveStream == null || base64 == null) {
                lastError = "文件尚未准备好";
                return false;
            }
            try {
                byte[] data = Base64.decode(base64, Base64.DEFAULT);
                saveStream.write(data);
                writtenBytes += data.length;
                return true;
            } catch (Exception exception) {
                lastError = safeMessage(exception);
                return false;
            }
        }

        @JavascriptInterface
        public String finishSave() {
            if (saveStream == null) {
                lastError = "没有正在保存的文件";
                return "";
            }
            try {
                saveStream.flush();
                saveStream.close();
                saveStream = null;
                if (pendingUri != null) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    int updated = getContentResolver().update(pendingUri, values, null, null);
                    if (updated <= 0) {
                        lastError = "无法完成文件发布";
                        return "";
                    }
                    String result = "已保存到 下载/听境/" + displayName;
                    pendingUri = null;
                    return result;
                }
                return "已保存";
            } catch (Exception exception) {
                lastError = safeMessage(exception);
                return "";
            }
        }

        @JavascriptInterface
        public void cancelSave() {
            cancelPendingSave();
        }

        @JavascriptInterface
        public String getLastError() {
            return lastError == null ? "" : lastError;
        }
    }

    private static String safeMessage(Exception exception) {
        String message = exception.getMessage();
        return message == null || message.isEmpty() ? exception.getClass().getSimpleName() : message;
    }

    private static String sanitizeFilename(String name) {
        String value = name == null ? "听境_考场模拟.wav" : name.trim();
        value = value.replaceAll("[\\\\/:*?\"<>|\\r\\n]", "_");
        if (value.isEmpty()) value = "听境_考场模拟.wav";
        if (value.length() > 120) value = value.substring(0, 120);
        return value;
    }

    private void cancelPendingSave() {
        if (saveStream != null) {
            try {
                saveStream.close();
            } catch (Exception ignored) {
            }
            saveStream = null;
        }
        if (pendingUri != null) {
            try {
                getContentResolver().delete(pendingUri, null, null);
            } catch (Exception ignored) {
            }
            pendingUri = null;
        }
        writtenBytes = 0;
    }
}
