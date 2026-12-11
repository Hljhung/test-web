#include <stdio.h>

int main(void) {
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, m, i, j, a[15][15], b[15][15], dr = 0, dc = 0;
        long long best;
        scanf("%d %d", &n, &m);
        for (i = 0; i < n; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
        best = -1;
        for (i = 0; i < n; i++) {
            long long s = 0;
            for (j = 0; j < m; j++) s += a[i][j];
            if (s > best) { best = s; dr = i; }
        }
        {
            int r = 0, c;
            for (i = 0; i < n; i++) {
                if (i == dr) continue;
                for (c = 0; c < m; c++) b[r][c] = a[i][c];
                r++;
            }
            best = -1;
            for (j = 0; j < m; j++) {
                long long s = 0;
                for (i = 0; i < r; i++) s += b[i][j];
                if (s > best) { best = s; dc = j; }
            }
            printf("Test %d:\n", tc);
            for (i = 0; i < r; i++) {
                int k = 0;
                for (c = 0; c < m; c++) {
                    if (c == dc) continue;
                    if (k++) printf(" ");
                    printf("%d", b[i][c]);
                }
                printf("\n");
            }
        }
    }
    return 0;
}
