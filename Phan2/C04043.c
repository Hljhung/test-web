#include <stdio.h>
#include <stdlib.h>

static int cmp(const void *a, const void *b) {
    long long x = *(const long long *)a, y = *(const long long *)b;
    return (x < y) ? -1 : (x > y);
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        static long long a[5005];
        int n, i, l, r, ok = 0;
        scanf("%d", &n);
        for (i = 0; i < n; i++) {
            scanf("%lld", &a[i]);
            a[i] *= a[i];
        }
        qsort(a, n, sizeof(long long), cmp);
        for (i = n - 1; i >= 2 && !ok; i--) {
            l = 0;
            r = i - 1;
            while (l < r) {
                long long s = a[l] + a[r];
                if (s == a[i]) { ok = 1; break; }
                if (s < a[i]) l++;
                else r--;
            }
        }
        printf(ok ? "YES\n" : "NO\n");
    }
    return 0;
}
