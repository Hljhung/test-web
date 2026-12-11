#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    unsigned long long f[100];
    f[1] = 1; f[2] = 1;
    for (int i = 3; i <= 92; i++) f[i] = f[i - 1] + f[i - 2];
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        printf("%llu\n", f[n]);
    }
    return 0;
}
