package io.github.oiress.recomplauncher

import android.os.Bundle
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {

    private val triggers = PadTriggers()

    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(RecompNativePlugin::class.java)
        super.onCreate(savedInstanceState)
    }

    /**
     * El mando, convertido en teclas para la interfaz (que se maneja con el teclado):
     * A = Intro, B = Escape (atrás), X = F2, Y = F3, LB y RB = RePág y AvPág, LT y RT = F7 y F8, pulsar el
     * stick derecho = F6, Start = F10 y Select = F9.
     * X, Y y los demás van a teclas de función para que no escriban en un campo de texto. La cruceta y el
     * stick izquierdo ya llegan como flechas; el botón central de la cruceta (mandos de TV) es Intro.
     * Mantener un botón cuenta una vez, salvo LB y RB.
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
            KeyEvent.KEYCODE_BUTTON_L2 -> return triggerButton(event, PadTriggers.Side.LEFT)
            KeyEvent.KEYCODE_BUTTON_R2 -> return triggerButton(event, PadTriggers.Side.RIGHT)
            KeyEvent.KEYCODE_BUTTON_THUMBR -> KeyEvent.KEYCODE_F6
            // Pulsar el stick izquierdo no hace nada. Sin atenderlo, Android lo convierte en el botón central: en A.
            KeyEvent.KEYCODE_BUTTON_THUMBL -> return true
            KeyEvent.KEYCODE_BUTTON_START -> KeyEvent.KEYCODE_F10
            KeyEvent.KEYCODE_BUTTON_SELECT -> KeyEvent.KEYCODE_F9
            else -> 0
        }
        if (mapped == 0) return super.dispatchKeyEvent(event)
        // La página no distingue una repetición (en la WebView, KeyboardEvent.repeat es siempre false): mantener A
        // abriría una ficha y pulsaría también su botón. LB y RB sí se repiten, para pasar de sección en sección.
        val repeats = mapped == KeyEvent.KEYCODE_PAGE_UP || mapped == KeyEvent.KEYCODE_PAGE_DOWN
        if (event.repeatCount > 0 && !repeats) return true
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

    /**
     * Los gatillos que llegan como ejes: LTRIGGER y RTRIGGER o, en otros mandos, BRAKE y GAS (algunos mandan los
     * dos). El aviso sigue su camino, porque el stick izquierdo va en él y de ahí salen sus flechas.
     */
    override fun dispatchGenericMotionEvent(event: MotionEvent): Boolean {
        if (event.isFromSource(InputDevice.SOURCE_JOYSTICK) && event.actionMasked == MotionEvent.ACTION_MOVE) {
            // Cada aviso puede traer varias lecturas: las de antes y la de ahora.
            for (i in 0 until event.historySize) {
                triggerAxes(event, event.getHistoricalEventTime(i)) { event.getHistoricalAxisValue(it, i) }
            }
            triggerAxes(event, event.eventTime) { event.getAxisValue(it) }
        }
        return super.dispatchGenericMotionEvent(event)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (!hasFocus) triggers.reset()
    }

    private fun triggerButton(event: KeyEvent, side: PadTriggers.Side): Boolean {
        val change = when (event.action) {
            KeyEvent.ACTION_DOWN -> triggers.button(event.deviceId, side, true)
            KeyEvent.ACTION_UP -> triggers.button(event.deviceId, side, false)
            else -> null
        }
        triggerKey(side, change, event.eventTime, event.deviceId)
        // Siempre atendido: lo que cuenta ya ha salido como F7 o F8.
        return true
    }

    private inline fun triggerAxes(event: MotionEvent, time: Long, value: (Int) -> Float) {
        val left = maxOf(value(MotionEvent.AXIS_LTRIGGER), value(MotionEvent.AXIS_BRAKE))
        val right = maxOf(value(MotionEvent.AXIS_RTRIGGER), value(MotionEvent.AXIS_GAS))
        triggerKey(PadTriggers.Side.LEFT, triggers.axis(event.deviceId, PadTriggers.Side.LEFT, left), time, event.deviceId)
        triggerKey(PadTriggers.Side.RIGHT, triggers.axis(event.deviceId, PadTriggers.Side.RIGHT, right), time, event.deviceId)
    }

    private fun triggerKey(side: PadTriggers.Side, change: PadTriggers.Change?, time: Long, device: Int) {
        if (change == null) return
        val action = if (change == PadTriggers.Change.DOWN) KeyEvent.ACTION_DOWN else KeyEvent.ACTION_UP
        val code = if (side == PadTriggers.Side.LEFT) KeyEvent.KEYCODE_F7 else KeyEvent.KEYCODE_F8
        super.dispatchKeyEvent(KeyEvent(time, time, action, code, 0, 0, device, 0, 0, InputDevice.SOURCE_KEYBOARD))
    }
}
