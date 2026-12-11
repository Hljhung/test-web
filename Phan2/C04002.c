#include <stdio.h>

static int isPrime(int x) {
    if (x < 2) return 0;
    if (x % 2 == 0) return x == 2;
    for (int d = 3; d * d <= x; d += 2)
        if (x % d == 0) return 0;
    return 1;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int first = 1;
        for (int i = 0; i < n; i++) {
            int x;
            if (scanf("%d", &x) != 1) break;
            if (isPrime(x)) {
                if (!first) printf(" ");
                printf("%d", x);
                first = 0;
            }
        }
        printf("\n");
    }
    return 0;
}
