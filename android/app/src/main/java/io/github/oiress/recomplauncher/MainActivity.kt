package io.github.oiress.recomplauncher

import android.os.Bundle
import android.view.InputDevice
import android.view.KeyEvent
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(RecompNativePlugin::class.java)
        super.onCreate(savedInstanceState)
    }

    /**
     * El mando, convertido en teclas para la interfaz (que se maneja con el teclado):
     * A = Intro, B = Escape (atrás), X = F2, Y = F3, LB y RB = RePág y AvPág, Start = F10 y Select = F9.
     * X e Y van a teclas de función para que no escriban en un campo de texto. La cruceta y el stick
     * izquierdo ya llegan como flechas; el botón central de la cruceta (mandos de TV) es Intro.
     */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        val mapped = when (event.keyCode) {
            KeyEvent.KEYCODE_BUTTON_A -> KeyEvent.KEYCODE_ENTER
            KeyEvent.KEYCODE_BUTTON_B -> KeyEvent.KEYCODE_ESCAPE
            KeyEvent.KEYCODE_BUTTON_X -> KeyEvent.KEYCODE_F2
            KeyEvent.KEYCODE_BUTTON_Y -> KeyEvent.KEYCODE_F3
            KeyEvent.KEYCODE_DPAD_CENTER -> KeyEvent.KEYCODE_ENTER
            KeyEvent.KEYCODE_BUTTON_L1 -> KeyEvent.KEYCODE_PAGE_UP
            KeyEvent.KEYCODE_BUTTON_R1 -> KeyEvent.KEYCODE_PAGE_DOWN
            KeyEvent.KEYCODE_BUTTON_START -> KeyEvent.KEYCODE_F10
            KeyEvent.KEYCODE_BUTTON_SELECT -> KeyEvent.KEYCODE_F9
            else -> 0
        }
        if (mapped == 0) return super.dispatchKeyEvent(event)
        val copy = KeyEvent(
            event.downTime,
            event.eventTime,
            event.action,
            mapped,
            event.repeatCount,
            event.metaState,
            event.deviceId,
            event.scanCode,
            event.flags,
            InputDevice.SOURCE_KEYBOARD
        )
        return super.dispatchKeyEvent(copy)
    }
}
