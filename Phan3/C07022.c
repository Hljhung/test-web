#include <stdio.h>
#include <string.h>

static char name[10005][128];
static double sc[10005][3];
static int cnt = 0;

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
            for (int i = 0; i < cnt; i++)
                if (sc[i][0] < sc[i][1] && sc[i][1] < sc[i][2])
                    printf("%d %s %.1f %.1f %.1f\n", i + 1, name[i], sc[i][0], sc[i][1], sc[i][2]);
            break;
        } else break;
    }
    return 0;
}

