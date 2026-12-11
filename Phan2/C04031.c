#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 1; tc <= t; tc++) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int a[105];
        for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
        int best = 0, cnt = 0;
        int st[105], en[105];
        int s = 0;
        for (int i = 1; i <= n; i++) {
            if (i < n && a[i] > a[i - 1]) continue;
            int len = i - s;
            if (len > best) { best = len; cnt = 0; }
            if (len == best) { st[cnt] = s; en[cnt] = i - 1; cnt++; }
            s = i;
        }
        printf("Test %d:\n%d\n", tc, best);
        for (int k = 0; k < cnt; k++) {
            for (int i = st[k]; i <= en[k]; i++) {
                if (i > st[k]) printf(" ");
                printf("%d", a[i]);
            }
            printf("\n");
        }
    }
    return 0;
}
