#include <stdio.h>
#include <stdlib.h>

typedef struct { long long v; int idx; } Item;

static int cmpVal(const void *a, const void *b) {
    long long x = *(const long long *)a, y = *(const long long *)b;
    return (x < y) ? -1 : (x > y);
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        static long long a[100005];
        int n, i;
        scanf("%d", &n);
        for (i = 0; i < n; i++) scanf("%lld", &a[i]);
        qsort(a, n, sizeof(long long), cmpVal);
        {
            long long best = a[1] - a[0];
            long long cnt = 1;
            for (i = 2; i < n; i++) {
                long long d = a[i] - a[i - 1];
                if (d < best) { best = d; cnt = 1; }
                else if (d == best) cnt++;
            }
            printf("%lld %lld\n", best, cnt);
        }
    }
    return 0;
}
