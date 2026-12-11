#include <stdio.h>

int main(void) {
    int m, n, i, j, a[15][15], c1, c2;
    if (scanf("%d %d", &m, &n) != 2) return 0;
    for (i = 0; i < m; i++) for (j = 0; j < n; j++) scanf("%d", &a[i][j]);
    if (scanf("%d %d", &c1, &c2) != 2) return 0;
    c1--; c2--;
    for (i = 0; i < m; i++) {
        int tmp = a[i][c1]; a[i][c1] = a[i][c2]; a[i][c2] = tmp;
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
