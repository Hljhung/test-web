#include <stdio.h>

int main(void) {
    int n, m, k;
    if (scanf("%d %d %d", &n, &m, &k) != 3) return 0;
    int cov[1005] = {0};
    for (int i = 0; i < m; i++) {
        int x;
        if (scanf("%d", &x) != 1) break;
        int l = x - k, r = x + k;
        if (l < 1) l = 1;
        if (r > n) r = n;
        for (int j = l; j <= r; j++) cov[j] = 1;
    }
    int add = 0;
    for (int i = 1; i <= n; i++) {
        if (cov[i]) continue;
        int p = i + k;
        if (p > n) p = n;
        int l = p - k, r = p + k;
        if (l < 1) l = 1;
        if (r > n) r = n;
        for (int j = l; j <= r; j++) cov[j] = 1;
        add++;
    }
    printf("%d\n", add);
    return 0;
}
