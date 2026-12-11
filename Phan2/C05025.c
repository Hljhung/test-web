#include <stdio.h>

int main(void) {
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, m, i, j, k, l, a[105][105];
        scanf("%d %d", &n, &m);
        for (i = 0; i < n; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
        for (i = 0; i < n; i++) {
            for (j = 0; j < m; j++) {
                for (k = i; k < n; k++) {
                    for (l = j; l < m; l++) {
                        if (a[i][j] > a[k][l]) {
                            int tmp = a[i][j];
                            a[i][j] = a[k][l];
                            a[k][l] = tmp;
                        }
                    }
                }
            }
        }
        printf("Test %d:\n", tc);
        for (i = 0; i < n; i++) {
            for (j = 0; j < m; j++) {
                if (j) printf(" ");
                printf("%d", a[i][j]);
            }
            printf("\n");
        }
    }
    return 0;
}
