#include <stdio.h>
#include <math.h>

int main(void) {
    int t;
    long long n;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        if (scanf("%lld", &n) != 1) return 0;
        long long r = (long long)(sqrt((double)n) + 0.5);
        while (r > 0 && r * r > n) r--;
        while ((r + 1) * (r + 1) <= n) r++;
        if (r * r == n) printf("YES\n");
        else printf("NO\n");
    }
    return 0;
}
