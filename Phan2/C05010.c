#include <stdio.h>

static int isp(int x) {
    int i;
    if (x < 2) return 0;
    for (i = 2; i * i <= x; i++) if (x % i == 0) return 0;
    return 1;
}

int main(void) {
    int n, i, j, a[55][55];
    long long s = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) scanf("%d", &a[i][j]);
    for (i = 0; i < n; i++) for (j = i; j < n; j++) if (isp(a[i][j])) s += a[i][j];
    printf("%lld\n", s);
    return 0;
}
