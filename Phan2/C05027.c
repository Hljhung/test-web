#include <stdio.h>

int main(void) {
    int n, i;
    long long ma = -1, mb = -1, a, b;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) {
        scanf("%lld %lld", &a, &b);
        if (ma < 0 || a < ma) ma = a;
        if (mb < 0 || b < mb) mb = b;
    }
    printf("%lld\n", ma * mb);
    return 0;
}
