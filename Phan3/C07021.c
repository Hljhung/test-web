#include <stdio.h>
#include <string.h>

static char name[10005][128];
static double sc[10005][3];
static int id[10005], cnt = 0;

static void readline(char *buf, int sz) {
    int c, i = 0;
    while ((c = getchar()) != EOF && (c == '\n' || c == '\r' || c == ' ' || c == '\t'));
    if (c == EOF) { buf[0] = 0; return; }
    buf[i++] = (char)c;
    while ((c = getchar()) != EOF && c != '\n') { if (i < sz - 1) buf[i++] = (char)c; }
    while (i > 0 && (buf[i - 1] == '\r' || buf[i - 1] == ' ' || buf[i - 1] == '\t')) i--;
    buf[i] = 0;
}

static void readscore(int idx) {
    scanf("%lf %lf %lf", &sc[idx][0], &sc[idx][1], &sc[idx][2]);
}

int main(void) {
    int ch;
    while (scanf("%d", &ch) == 1) {
        if (ch == 1) {
            int k; scanf("%d", &k);
            for (int i = 0; i < k; i++) {
                int idx = cnt++;
                readline(name[idx], sizeof(name[idx]));
                readscore(idx);
            }
            printf("%d\n", k);
        } else if (ch == 2) {
            int pid; scanf("%d", &pid);
            int idx = pid - 1;
            readline(name[idx], sizeof(name[idx]));
            readscore(idx);
            printf("%d\n", pid);
        } else if (ch == 3) {
            for (int i = 0; i < cnt; i++) id[i] = i;
            for (int i = 0; i < cnt; i++)
                for (int j = i + 1; j < cnt; j++) {
                    double a = sc[id[i]][0] + sc[id[i]][1] + sc[id[i]][2];
                    double b = sc[id[j]][0] + sc[id[j]][1] + sc[id[j]][2];
                    if (b < a - 1e-9) { int t = id[i]; id[i] = id[j]; id[j] = t; }
                }
            for (int i = 0; i < cnt; i++) {
                int p = id[i];
                printf("%d %s %.1f %.1f %.1f\n", p + 1, name[p], sc[p][0], sc[p][1], sc[p][2]);
            }
            break;
        } else break;
    }
    return 0;
}

