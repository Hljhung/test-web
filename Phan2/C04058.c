#include <stdio.h>

int main(void) {
    int mark[1001] = {0};
    for (int i = 2; i * i <= 1000; i++)
        if (!mark[i])
            for (int j = i * i; j <= 1000; j += i) mark[j] = 1;
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int have[1001] = {0};
        for (int i = 0; i < n; i++) { int x; if (scanf("%d", &x) != 1) break; if (!mark[x] && x >= 2) have[x] = 1; }
        int first = 1;
        for (int i = 2; i <= 1000; i++) if (have[i]) { if (!first) printf(" "); printf("%d", i); first = 0; }
        printf("\n");
    }
    return 0;
}
