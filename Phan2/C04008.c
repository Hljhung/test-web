#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 1; tc <= t; tc++) {
        int n, m, p;
        if (scanf("%d %d %d", &n, &m, &p) != 3) break;
        int a[105], b[105];
        for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
        for (int i = 0; i < m; i++) if (scanf("%d", &b[i]) != 1) break;
        int out[220], k = 0;
        for (int i = 0; i < p; i++) out[k++] = a[i];
        for (int i = 0; i < m; i++) out[k++] = b[i];
        for (int i = p; i < n; i++) out[k++] = a[i];
        printf("Test %d:\n", tc);
        for (int i = 0; i < k; i++) {
            printf("%d", out[i]);
            if (i + 1 < k) printf(" ");
        }
        printf("\n");
    }
    return 0;
}
