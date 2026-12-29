package io.github.oiress.recomplauncher

/**
 * Los gatillos del mando (LT y RT). Unos mandos los mandan como botones, otros como ejes y muchos de las dos
 * maneras a la vez: aquí se juntan, y cada vez que aprietas uno cuenta una sola pulsación.
 * No depende de Android: se prueba en la JVM (PadTriggersTest).
 */
class PadTriggers {

    enum class Side { LEFT, RIGHT }

    /** Lo que cambia con cada aviso del mando: se acaba de apretar o de soltar. */
    enum class Change { DOWN, UP }

    private class State {
        var button = false
        var axis = false
        /** Este mando también lo manda como botón: el eje ya no hace falta. */
        var digital = false
        val pressed get() = button || (axis && !digital)
    }

    private val states = HashMap<Pair<Int, Side>, State>()

    /** El botón (L2 o R2). null si no cambia nada: ya estaba apretado, o es la repetición de mantenerlo. */
    fun button(device: Int, side: Side, down: Boolean): Change? = change(device, side) {
        it.digital = true
        it.button = down
    }

    /**
     * El eje, de 0 (suelto) a 1. Se aprieta a medio recorrido y se suelta bastante antes del final, para que no
     * se repita si el dedo tiembla en el límite.
     */
    fun axis(device: Int, side: Side, value: Float): Change? = change(device, side) {
        it.axis = if (it.axis) value > RELEASE else value >= PRESS
    }

    /** La app deja de recibir el mando (se abre un juego, un aviso de Android…): lo apretado se suelta fuera. */
    fun reset() {
        for (s in states.values) {
            s.button = false
            s.axis = false
        }
    }

    private inline fun change(device: Int, side: Side, update: (State) -> Unit): Change? {
        val s = states.getOrPut(device to side) { State() }
        val before = s.pressed
        update(s)
        return if (s.pressed == before) null else if (s.pressed) Change.DOWN else Change.UP
    }

    private companion object {
        const val PRESS = 0.5f
        const val RELEASE = 0.3f
    }
}
