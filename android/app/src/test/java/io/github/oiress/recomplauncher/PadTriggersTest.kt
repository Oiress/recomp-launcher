package io.github.oiress.recomplauncher

import io.github.oiress.recomplauncher.PadTriggers.Change
import io.github.oiress.recomplauncher.PadTriggers.Side
import org.junit.Assert.assertEquals
import org.junit.Test

/** Los gatillos del mando: una pulsación cada vez que aprietas, los mande como los mande. */
class PadTriggersTest {

    private val t = PadTriggers()

    /** El recorrido del gatillo, muestra a muestra: solo lo que cambia. */
    private fun pull(vararg values: Float, device: Int = 1, side: Side = Side.LEFT): List<Change> =
        values.toList().mapNotNull { t.axis(device, side, it) }

    @Test
    fun comoBoton() {
        assertEquals(Change.DOWN, t.button(1, Side.LEFT, true))
        // Mantenerlo apretado repite el aviso: no cuenta otra vez.
        assertEquals(null, t.button(1, Side.LEFT, true))
        assertEquals(Change.UP, t.button(1, Side.LEFT, false))
        assertEquals(Change.DOWN, t.button(1, Side.LEFT, true))
    }

    @Test
    fun comoEje() {
        assertEquals(listOf(Change.DOWN, Change.UP), pull(0.1f, 0.4f, 0.7f, 1f, 1f, 0.6f, 0.2f, 0f))
        // Un tirón rápido puede llegar de golpe.
        assertEquals(listOf(Change.DOWN, Change.UP), pull(1f, 0f))
    }

    @Test
    fun elDedoQueTiemblaNoRepite() {
        assertEquals(listOf(Change.DOWN), pull(0.48f, 0.52f, 0.47f, 0.51f, 0.4f, 0.55f))
        assertEquals(listOf(Change.UP), pull(0.29f, 0.35f, 0.45f, 0.31f))
    }

    @Test
    fun rozarloNoCuenta() {
        assertEquals(emptyList<Change>(), pull(0.05f, 0.2f, 0.45f, 0.1f, 0f))
    }

    @Test
    fun deLasDosManeras() {
        // El botón salta al empezar a apretar, y el eje va detrás.
        assertEquals(Change.DOWN, t.button(1, Side.RIGHT, true))
        assertEquals(emptyList<Change>(), pull(0.6f, 1f, 0.4f, 0f, side = Side.RIGHT))
        assertEquals(Change.UP, t.button(1, Side.RIGHT, false))
    }

    @Test
    fun deLasDosManerasElEjePrimero() {
        // La primera vez aún no se sabe que también manda el botón: la pulsación es una igual.
        assertEquals(listOf(Change.DOWN), pull(0.3f, 0.6f))
        assertEquals(null, t.button(1, Side.LEFT, true))
        assertEquals(emptyList<Change>(), pull(1f, 0.6f))
        assertEquals(Change.UP, t.button(1, Side.LEFT, false))
        assertEquals(emptyList<Change>(), pull(0.6f, 0.2f, 0f))
    }

    @Test
    fun losEjesQueLleganTardeNoRepiten() {
        // Con la app ocupada, Android entrega los botones y, en el siguiente fotograma, los ejes de ese rato.
        assertEquals(Change.DOWN, t.button(1, Side.LEFT, true))
        assertEquals(Change.UP, t.button(1, Side.LEFT, false))
        assertEquals(emptyList<Change>(), pull(0.2f, 0.8f, 1f, 0.5f, 0f))
    }

    @Test
    fun cadaMandoYCadaGatilloPorSuLado() {
        assertEquals(listOf(Change.DOWN), pull(1f, device = 1))
        assertEquals(listOf(Change.DOWN), pull(1f, device = 2))
        assertEquals(listOf(Change.DOWN), pull(1f, device = 1, side = Side.RIGHT))
        assertEquals(listOf(Change.UP), pull(0f, device = 1))
        // El 1 manda además el botón; el 2 sigue yendo por el eje.
        assertEquals(Change.DOWN, t.button(1, Side.LEFT, true))
        assertEquals(listOf(Change.UP, Change.DOWN), pull(0f, 1f, device = 2))
    }

    @Test
    fun apretadoAlSalirDeLaApp() {
        // Se abre un juego con el gatillo apretado y se suelta allí: al volver, la siguiente vez cuenta.
        assertEquals(listOf(Change.DOWN), pull(1f))
        t.reset()
        assertEquals(listOf(Change.DOWN, Change.UP), pull(1f, 0f))
        assertEquals(Change.DOWN, t.button(2, Side.LEFT, true))
        t.reset()
        assertEquals(Change.DOWN, t.button(2, Side.LEFT, true))
    }
}
