/*
 * Juego falso para las pruebas de Linux (tests/linux/app.mjs). Lo compila la propia prueba con cc.
 * - Apunta en marcador.txt, junto al ejecutable, que lo han abierto (y con qué argumentos).
 * - Guarda una «partida» en $XDG_DATA_HOME/<nombre>/partida.sav, o en $XDG_CONFIG_HOME si junto al ejecutable
 *   hay un base.txt que dice «config». <nombre> es el del ejecutable sin extensión. La partida es un contador
 *   que sube cada vez.
 * - Espera JUEGO_SEGUNDOS (2 si no se dice) y sale.
 */
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

static void mkdirs(const char *path) {
  char tmp[PATH_MAX];
  snprintf(tmp, sizeof tmp, "%s", path);
  for (char *p = tmp + 1; *p; p++)
    if (*p == '/') {
      *p = 0;
      mkdir(tmp, 0755);
      *p = '/';
    }
  mkdir(tmp, 0755);
}

int main(int argc, char **argv) {
  char dir[PATH_MAX];
  ssize_t n = readlink("/proc/self/exe", dir, sizeof dir - 1);
  if (n <= 0) return 2;
  dir[n] = 0;
  char *slash = strrchr(dir, '/');
  char name[256];
  snprintf(name, sizeof name, "%s", slash + 1);
  *slash = 0;
  char *dot = strchr(name, '.');
  if (dot && dot != name) *dot = 0;
  char *dash = strchr(name, '-');
  if (dash && dash != name) *dash = 0;

  char path[PATH_MAX];
  snprintf(path, sizeof path, "%s/marcador.txt", dir);
  FILE *f = fopen(path, "a");
  if (f) {
    fprintf(f, "abierto");
    for (int i = 1; i < argc; i++) fprintf(f, " %s", argv[i]);
    fprintf(f, "\n");
    fclose(f);
  }

  int config = 0;
  snprintf(path, sizeof path, "%s/base.txt", dir);
  f = fopen(path, "r");
  if (f) {
    char word[32] = {0};
    if (fgets(word, sizeof word, f) && strncmp(word, "config", 6) == 0) config = 1;
    fclose(f);
  }
  const char *home = getenv("HOME");
  const char *xdg = getenv(config ? "XDG_CONFIG_HOME" : "XDG_DATA_HOME");
  char base[PATH_MAX];
  if (xdg && xdg[0] == '/') snprintf(base, sizeof base, "%s", xdg);
  else snprintf(base, sizeof base, "%s/%s", home ? home : "/tmp", config ? ".config" : ".local/share");
  char saves[PATH_MAX];
  snprintf(saves, sizeof saves, "%s/%s", base, name);
  mkdirs(saves);

  snprintf(path, sizeof path, "%s/partida.sav", saves);
  long count = 0;
  f = fopen(path, "r");
  if (f) {
    if (fscanf(f, "%ld", &count) != 1) count = 0;
    fclose(f);
  }
  f = fopen(path, "w");
  if (f) {
    fprintf(f, "%ld\n", count + 1);
    fclose(f);
  }

  const char *secs = getenv("JUEGO_SEGUNDOS");
  sleep(secs ? (unsigned)atoi(secs) : 2);
  return 0;
}
