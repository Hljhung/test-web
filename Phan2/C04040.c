#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        int n, i;
        long long x, best, cur;
        scanf("%d", &n);
        scanf("%lld", &x);
        best = cur = x;
        for (i = 1; i < n; i++) {
            scanf("%lld", &x);
            cur = (cur + x > x) ? cur + x : x;
            if (cur > best) best = cur;
        }
        printf("%lld\n", best);
    }
    return 0;
}
