#include <stdio.h>
#include <stdlib.h>

static int cmp(const void *a, const void *b) {
    return *(const int *)a - *(const int *)b;
}

int main(void) {
    int n, a[105], i, k = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    qsort(a, n, sizeof(int), cmp);
    for (i = 0; i < n; i++) if (a[i] % 2 == 0) { if (k++) printf(" "); printf("%d", a[i]); }
    for (i = 0; i < n; i++) if (a[i] % 2 != 0) { if (k++) printf(" "); printf("%d", a[i]); }
    printf("\n");
    return 0;
}
