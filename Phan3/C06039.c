#include <stdio.h>
#include <string.h>

static char s[55][55], dbl[110];

int main(void) {
    int n;
    while (scanf("%d", &n) == 1) {
        for (int i = 0; i < n; i++)
            if (scanf("%54s", s[i]) != 1) return 0;
        int len = (int)strlen(s[0]), best = -1;
        for (int r = 0; r < len; r++) {
            char target[55];
            for (int i = 0; i < len; i++) target[i] = s[0][(r + i) % len];
            target[len] = 0;
            int total = 0, ok = 1;
            for (int i = 0; i < n && ok; i++) {
                if ((int)strlen(s[i]) != len) { ok = 0; break; }
                strcpy(dbl, s[i]);
                strcat(dbl, s[i]);
                char *pos = strstr(dbl, target);
                if (pos == NULL || (int)(pos - dbl) >= len) { ok = 0; break; }
                total += (int)(pos - dbl);
            }
            if (ok && (best < 0 || total < best)) best = total;
        }
        printf("%d\n", best);
    }
    return 0;
}
