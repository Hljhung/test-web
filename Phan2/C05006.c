#include <stdio.h>

int main(void) {
    int m, n, i, j, a[15][15], r1, r2;
    if (scanf("%d %d", &m, &n) != 2) return 0;
    for (i = 0; i < m; i++) for (j = 0; j < n; j++) scanf("%d", &a[i][j]);
    if (scanf("%d %d", &r1, &r2) != 2) return 0;
    r1--; r2--;
    for (j = 0; j < n; j++) {
        int tmp = a[r1][j]; a[r1][j] = a[r2][j]; a[r2][j] = tmp;
    }
    for (i = 0; i < m; i++) {
        for (j = 0; j < n; j++) {
            if (j) printf(" ");
            printf("%d", a[i][j]);
        }
        printf("\n");
    }
    return 0;
}
