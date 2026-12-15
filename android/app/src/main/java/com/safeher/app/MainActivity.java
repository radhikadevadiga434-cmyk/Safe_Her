package com.safeher.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.safeher.app.location.SafeHerLocationPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SafeHerLocationPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
