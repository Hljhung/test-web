#include <stdio.h>

static int isprime(int x) {
    if (x < 2) return 0;
    for (int i = 2; (long long)i * i <= x; i++)
        if (x % i == 0) return 0;
    return 1;
}

int main(void) {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) {
            int x;
            scanf("%d", &x);
            printf(j ? " %d" : "%d", isprime(x));
        }
        printf("\n");
    }
    return 0;
}
