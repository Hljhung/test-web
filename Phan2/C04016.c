#include <stdio.h>

int main(void) {
    static char comp[10001];
    int i, j, t, tc;
    for (i = 2; i <= 10000; i++) {
        if (!comp[i]) {
            for (j = i * i; j <= 10000; j += i) comp[j] = 1;
        }
    }
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, cnt[10001] = {0};
        scanf("%d", &n);
        for (i = 0; i < n; i++) {
            int x;
            scanf("%d", &x);
            if (x >= 2 && x <= 10000 && !comp[x]) cnt[x]++;
        }
        printf("Test %d:\n", tc);
        for (i = 2; i <= 10000; i++) if (cnt[i]) printf("%d xuat hien %d lan\n", i, cnt[i]);
    }
    return 0;
}
