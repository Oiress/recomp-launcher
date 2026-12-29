/** El sistema en el que corre el launcher, para los textos que cambian de uno a otro. */
export const isLinux = (): boolean => window.rl?.platform === 'linux'

/**
 * Para qué sistema se buscan las descargas de los juegos: en Windows, la de Windows; en Linux, la de Linux y, si no
 * la hay, la de Windows (que se abre con Proton). Para frases como «sin descarga para …».
 */
export const downloadsFor = (): string => (isLinux() ? 'Linux ni Windows' : 'Windows')
