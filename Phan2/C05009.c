#include <stdio.h>

int main(void) {
    int m, i, j, a[25][25];
    if (scanf("%d", &m) != 1) return 0;
    for (i = 0; i < m; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
    for (i = 0; i < m; i++) {
        int t = a[i][i]; a[i][i] = a[i][m - 1 - i]; a[i][m - 1 - i] = t;
    }
    for (i = 0; i < m; i++) {
        for (j = 0; j < m; j++) {
            if (j) printf(" ");
            printf("%d", a[i][j]);
        }
        printf("\n");
    }
    return 0;
}
