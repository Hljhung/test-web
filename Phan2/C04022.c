#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    long long mn = -2000000000LL, mn2 = -2000000000LL;
    for (int i = 0; i < n; i++) {
        long long x;
        if (scanf("%lld", &x) != 1) break;
        if (x > mn) { mn2 = mn; mn = x; }
        else if (x > mn2 && x < mn) mn2 = x;
    }
    printf("%lld %lld\n", mn, mn2);
    return 0;
}
