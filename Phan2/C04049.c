#include <stdio.h>
#include <stdlib.h>

static long long gcd(long long a, long long b) {
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        static long long a[1005], b[1005];
        int n, i;
        scanf("%d", &n);
        for (i = 0; i < n; i++) scanf("%lld", &a[i]);
        b[0] = a[0];
        for (i = 1; i < n; i++) b[i] = a[i - 1] / gcd(a[i - 1], a[i]) * a[i];
        b[n] = a[n - 1];
        for (i = 0; i <= n; i++) {
            if (i) printf(" ");
            printf("%lld", b[i]);
        }
        printf("\n");
    }
    return 0;
}
