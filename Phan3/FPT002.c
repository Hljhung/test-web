#include <stdio.h>

int main(void) {
    int m, n, p, q;
    if (scanf("%d %d %d %d", &m, &n, &p, &q) != 4) return 0;
    static long long a[64][64], b[64][64], c[64][64], d[64][64], e[64][64];
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) scanf("%lld", &a[i][j]);
    for (int i = 0; i < n; i++)
        for (int j = 0; j < p; j++) scanf("%lld", &b[i][j]);
    for (int i = 0; i < p; i++)
        for (int j = 0; j < q; j++) scanf("%lld", &c[i][j]);
    for (int i = 0; i < m; i++)
        for (int j = 0; j < p; j++) {
            long long s = 0;
            for (int k = 0; k < n; k++) s += a[i][k] * b[k][j];
            d[i][j] = s;
        }
    for (int i = 0; i < m; i++)
        for (int j = 0; j < q; j++) {
            long long s = 0;
            for (int k = 0; k < p; k++) s += d[i][k] * c[k][j];
            e[i][j] = s;
        }
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < q; j++) printf(j ? " %lld" : "%lld", e[i][j]);
        printf("\n");
    }
    return 0;
}
