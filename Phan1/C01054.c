#include <stdio.h>

#define MAXV 2000001

int main(void) {
    static int spf[MAXV];
    int i, n;
    long long j;
    for (i = 2; i < MAXV; i++) {
        if (spf[i] == 0) {
            for (j = i; j < MAXV; j += i) {
                if (spf[j] == 0) spf[j] = i;
            }
        }
    }
    if (scanf("%d", &n) != 1) return 0;
    long long total = 0;
    while (n-- > 0) {
        int x;
        scanf("%d", &x);
        while (x > 1) {
            total += spf[x];
            x /= spf[x];
        }
    }
    printf("%lld\n", total);
    return 0;
}
