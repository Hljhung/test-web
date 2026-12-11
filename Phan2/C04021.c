#include <stdio.h>

int main(void) {
    int n, m, i, a[105];
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    scanf("%d", &m);
    m %= n;
    for (i = 0; i < n; i++) {
        if (i) printf(" ");
        printf("%d", a[(i - m + n * 2) % n]);
    }
    printf("\n");
    return 0;
}
