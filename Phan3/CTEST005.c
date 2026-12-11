#include <stdio.h>

int main(void) {
    int n, m, p;
    if (scanf("%d %d %d", &n, &m, &p) != 3) return 0;
    static long long a[64][64], b[64][64], c[64][64];
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) scanf("%lld", &a[i][j]);
    for (int i = 0; i < m; i++)
        for (int j = 0; j < p; j++) scanf("%lld", &b[i][j]);
    for (int i = 0; i < n; i++)
        for (int j = 0; j < p; j++) {
            long long s = 0;
            for (int k = 0; k < m; k++) s += a[i][k] * b[k][j];
            c[i][j] = s;
        }
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < p; j++) printf(j ? " %lld" : "%lld", c[i][j]);
        printf("\n");
    }
    return 0;
}
