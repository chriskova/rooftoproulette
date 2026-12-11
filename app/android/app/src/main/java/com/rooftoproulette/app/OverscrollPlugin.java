package com.rooftoproulette.app;

import android.view.View;
import android.webkit.WebView;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Android's stretch at the end of a scroll. Left alone, the web view stretches on any screen you drag past
 * its end, even one with nothing to scroll. The page turns it on only when the thing under your finger
 * actually scrolls (the way Samsung's own apps behave), and off everywhere else. Off from the start.
 */
@CapacitorPlugin(name = "Overscroll")
public class OverscrollPlugin extends Plugin {
    @Override
    public void load() {
        set(false);
    }

    void set(boolean on) {
        final WebView wv = getBridge().getWebView();
        if (wv == null) return;
        wv.post(() -> wv.setOverScrollMode(on ? View.OVER_SCROLL_ALWAYS : View.OVER_SCROLL_NEVER));
    }

    @PluginMethod
    public void set(PluginCall call) {
        set(Boolean.TRUE.equals(call.getBoolean("on", false)));
        call.resolve();
    }
}
