#include <stdio.h>

int main(void) {
    int n, a[105], i, j;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    for (i = 1; i <= n; i++) {
        for (j = i - 1; j > 0 && a[j] < a[j - 1]; j--) {
            int t = a[j]; a[j] = a[j - 1]; a[j - 1] = t;
        }
        printf("Buoc %d:", i - 1);
        for (j = 0; j < i; j++) printf(" %d", a[j]);
        printf("\n");
    }
    return 0;
}
