#include <stdio.h>

#define LIM 1000000

int main(void) {
    static char comp[LIM + 1];
    static long long pr[80000];
    int np = 0, i, t;
    long long j;
    for (i = 2; i <= LIM; i++) {
        if (!comp[i]) {
            pr[np++] = i;
            for (j = (long long)i * i; j <= LIM; j += i) comp[j] = 1;
        }
    }
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        long long l, r;
        int lo, hi, a, b, m;
        scanf("%lld %lld", &l, &r);
        lo = 0; hi = np;
        while (lo < hi) {
            m = (lo + hi) / 2;
            if (pr[m] * pr[m] >= l) hi = m;
            else lo = m + 1;
        }
        a = lo;
        lo = 0; hi = np;
        while (lo < hi) {
            m = (lo + hi) / 2;
            if (pr[m] * pr[m] > r) hi = m;
            else lo = m + 1;
        }
        b = lo;
        printf("%d\n", b - a);
    }
    return 0;
}
