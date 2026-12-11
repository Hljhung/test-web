#include <stdio.h>

typedef unsigned long long ull;

static ull gcd(ull a, ull b) {
    while (b) { ull r = a % b; a = b; b = r; }
    return a;
}

static ull lcm(ull a, ull b) { return a / gcd(a, b) * b; }

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n, m;
        if (scanf("%d %d", &n, &m) != 2) break;
        if (n > m) { int tmp = n; n = m; m = tmp; }
        ull r = 1;
        for (int k = n; k <= m; k++) r = lcm(r, (ull)k);
        printf("%llu\n", r);
    }
    return 0;
}
