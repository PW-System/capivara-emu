package com.capivaraemu.studio

import android.os.Bundle
import android.widget.FrameLayout
import com.getcapacitor.BridgeActivity

// Sem anúncios: o AdMob foi removido a pedido (banner e intersticial não são
// mais usados). Se um dia voltar, recriar AdMobManager + dependência
// play-services-ads no build.gradle + APPLICATION_ID no manifest.
class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        // Registrar nosso Plugin Customizado antes do super.onCreate
        registerPlugin(CapivaraPlugin::class.java)

        super.onCreate(savedInstanceState)

        // Setup Native SurfaceView behind Capacitor
        setupEmulatorSurface()
    }

    private fun setupEmulatorSurface() {
        val emulatorSurface = EmulatorSurfaceView(this)
        val params = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )
        // Add to the bottom of the stack (index 0)
        (window.decorView as FrameLayout).addView(emulatorSurface, 0, params)

        // Make WebView transparent so the SurfaceView shows through
        bridge.webView.setBackgroundColor(android.graphics.Color.TRANSPARENT)
    }

}
