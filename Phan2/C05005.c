#include <stdio.h>

int main(void) {
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, m, i, j, a[15][15];
        scanf("%d %d", &n, &m);
        for (i = 0; i < n; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
        printf("Test %d:\n", tc);
        for (i = 1; i < n; i++) {
            for (j = 1; j < m; j++) {
                if (j > 1) printf(" ");
                printf("%d", a[i][j]);
            }
            printf("\n");
        }
    }
    return 0;
}
