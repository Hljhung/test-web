#include <stdio.h>

int main(void) {
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, m, i, j, k, a[55][55];
        scanf("%d %d", &n, &m);
        for (i = 0; i < n; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
        printf("Test %d:\n", tc);
        for (i = 0; i < n; i++) {
            for (j = 0; j < n; j++) {
                long long s = 0;
                for (k = 0; k < m; k++) s += (long long)a[i][k] * a[j][k];
                if (j) printf(" ");
                printf("%lld", s);
            }
            printf("\n");
        }
    }
    return 0;
}
