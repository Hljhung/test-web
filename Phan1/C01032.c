#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        long long n, i, p = 1;
        scanf("%lld", &n);
        for (i = 2; i * i <= n; i++) {
            if (n % i == 0) {
                p *= i;
                while (n % i == 0) n /= i;
            }
        }
        if (n > 1) p *= n;
        printf("%lld\n", p);
    }
    return 0;
}
