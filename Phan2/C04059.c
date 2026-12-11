#include <stdio.h>

int main(void) {
    unsigned long long f[95];
    f[1] = 1; f[2] = 1;
    for (int i = 3; i <= 93; i++) f[i] = f[i - 1] + f[i - 2];
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int a, b;
        if (scanf("%d %d", &a, &b) != 2) break;
        int first = 1;
        for (int i = a; i <= b; i++) {
            if (!first) printf(" ");
            printf("%llu", f[i]);
            first = 0;
        }
        printf("\n");
    }
    return 0;
}
