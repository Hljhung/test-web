#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 1; tc <= t; tc++) {
        int n;
        if (scanf("%d", &n) != 1) break;
        printf("Test %d:\n", tc);
        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                int m = i < j ? i : j;
                long long s = 0;
                for (int k = 0; k <= m; k++) s += (long long)(k + 1) * (k + 1);
                if (j) printf(" ");
                printf("%lld", s);
            }
            printf("\n");
        }
        printf("\n");
    }
    return 0;
}
