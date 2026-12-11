#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    static long long a[100005], b[100005], c[200005];
    while (t--) {
        int m, n;
        char mode[8];
        scanf("%d %d %s", &m, &n, mode);
        for (int i = 0; i < m; i++) scanf("%lld", &a[i]);
        for (int i = 0; i < n; i++) scanf("%lld", &b[i]);
        char md = mode[0];
        int k = 0;
        if (md == 'F') {
            for (int i = 0; i < m; i++) c[k++] = a[i];
            for (int i = 0; i < n; i++) c[k++] = b[i];
        } else if (md == 'A') {
            for (int i = 0; i < n; i++) c[k++] = b[i];
            for (int i = 0; i < m; i++) c[k++] = a[i];
        } else {
            for (int i = 0; i < m; i++) c[k++] = a[i];
            for (int i = 0; i < n; i++) c[k++] = b[i];
            for (int i = 0; i < k; i++)
                for (int j = i + 1; j < k; j++) {
                    int sw = (md == 'T') ? (c[j] < c[i]) : (c[j] > c[i]);
                    if (sw) { long long tmp = c[i]; c[i] = c[j]; c[j] = tmp; }
                }
        }
        for (int i = 0; i < k; i++) printf(i ? " %lld" : "%lld", c[i]);
        printf("\n");
    }
    return 0;
}
