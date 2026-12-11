#include <stdio.h>

static int snt(long long n) {
    if (n < 2) return 0;
    if (n % 2 == 0) return n == 2;
    for (long long i = 3; i * i <= n; i += 2)
        if (n % i == 0) return 0;
    return 1;
}

static int check(long long n) {
    if (!snt(n)) return 0;
    long long x = 0;
    while (n > 0) {
        x = x * 10 + n % 10;
        n /= 10;
    }
    return snt(x);
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    for (int i = 0; i < n; i++) {
        long long a;
        if (scanf("%lld", &a) != 1) return 0;
        printf("%d ", check(a) ? 1 : 0);
    }
    printf("\n");
    return 0;
}