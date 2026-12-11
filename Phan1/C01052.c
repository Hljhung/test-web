#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        long long n, i, c = 0;
        scanf("%lld", &n);
        for (i = 1; i * i <= n; i++) {
            if (n % i == 0) {
                long long j = n / i;
                if (i % 2 == 0) c++;
                if (j != i && j % 2 == 0) c++;
            }
        }
        printf("%lld\n", c);
    }
    return 0;
}
