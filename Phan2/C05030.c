#include <stdio.h>

int main(void) {
    static int row[1005][3], col[1005][3];
    static char g[1005][1005];
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 0; tc < t; tc++) {
        int n, m, i, j, c;
        long long ans = 0;
        scanf("%d %d", &n, &m);
        for (i = 0; i < n; i++) {
            row[i][0] = row[i][1] = row[i][2] = 0;
            scanf("%s", g[i]);
        }
        for (j = 0; j < m; j++) col[j][0] = col[j][1] = col[j][2] = 0;
        for (i = 0; i < n; i++) {
            for (j = 0; j < m; j++) {
                int v = g[i][j] - '0';
                row[i][v]++;
                col[j][v]++;
            }
        }
        for (i = 0; i < n; i++) {
            for (j = 0; j < m; j++) {
                int v = g[i][j] - '0';
                if (v == 0) continue;
                for (c = 1; c < 3; c++) {
                    if (c == v) continue;
                    ans += (long long)row[i][c] * col[j][c];
                }
            }
        }
        printf("%lld\n", ans);
    }
    return 0;
}
