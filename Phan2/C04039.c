#include <stdio.h>

int main(void) {
    long long x, y;
    while (scanf("%lld %lld", &x, &y) == 2) {
        long long d = y - x;
        if (d < 0) d = -d;
        if (d == 0) { printf("0\n"); continue; }
        long long n = 1;
        for (;; n++) {
            long long m = (n + 1) / 2;
            long long mx = (n % 2 == 1) ? m * m : m * (m + 1);
            if (mx >= d) break;
        }
        printf("%lld\n", n);
    }
    return 0;
}
