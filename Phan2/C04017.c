#include <stdio.h>

int main(void) {
    static char comp[1001];
    int i, j, n, k = 0, first = 1;
    int a[105];
    for (i = 2; i <= 1000; i++) {
        if (!comp[i]) {
            for (j = i * i; j <= 1000; j += i) comp[j] = 1;
        }
    }
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) {
        int x;
        scanf("%d", &x);
        if (x >= 2 && x <= 1000 && !comp[x]) a[k++] = x;
    }
    printf("%d", k);
    for (i = 0; i < k; i++) printf(" %d", a[i]);
    printf("\n");
    (void)first;
    return 0;
}
