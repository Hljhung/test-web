#include <stdio.h>

int main(void) {
    long long n, i;
    int first = 1;
    if (scanf("%lld", &n) != 1) return 0;
    for (i = 2; i * i <= n; i++) {
        while (n % i == 0) {
            if (!first) printf("x");
            printf("%lld", i);
            first = 0;
            n /= i;
        }
    }
    if (n > 1) {
        if (!first) printf("x");
        printf("%lld", n);
    }
    printf("\n");
    return 0;
}
