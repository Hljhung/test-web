#include <stdio.h>

int main(void) {
    unsigned long long u0, d, n;
    if (scanf("%llu %llu %llu", &u0, &d, &n) != 3) return 0;
    unsigned long long s = 0;
    for (unsigned long long i = 0; i < n; i++) s += u0 + i * d;
    printf("%llu\n", s);
    return 0;
}
