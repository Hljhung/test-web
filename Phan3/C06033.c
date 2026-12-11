#include <stdio.h>
#include <string.h>

int main(void) {
    int n;
    while (scanf("%d", &n) == 1 && n != 0) {
        char s1[405], s2[405], s[810], cur[810], first[810];
        if (scanf("%s %s %s", s1, s2, s) != 3) break;
        int len = 2 * n, step = 0, ans = -1;
        first[0] = 0;
        while (step < 4000) {
            step++;
            for (int i = 0; i < len; i++) cur[i] = (i % 2 == 0) ? s2[i / 2] : s1[i / 2];
            cur[len] = 0;
            if (strcmp(cur, s) == 0) { ans = step; break; }
            if (strcmp(cur, first) == 0) break;
            if (step == 1) strcpy(first, cur);
            for (int i = 0; i < n; i++) { s1[i] = cur[i]; s2[i] = cur[n + i]; }
            s1[n] = s2[n] = 0;
        }
        printf("%d\n", ans);
    }
    return 0;
}
