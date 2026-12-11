#include <stdio.h>

int main(void) {
    int n, m, i, j, a[15][15];
    if (scanf("%d %d", &n, &m) != 2) return 0;
    for (i = 0; i < n; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
    for (i = 0; i < m; i++) {
        for (j = 0; j < n; j++) {
            if (j) printf(" ");
            printf("%d", a[j][i]);
        }
        printf("\n");
    }
    return 0;
}
