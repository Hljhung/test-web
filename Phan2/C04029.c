#include <stdio.h>

int main(void) {
    int n, a[105], i, j, step = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    for (i = 0; i < n - 1; i++) {
        int swapped = 0;
        for (j = 0; j < n - 1 - i; j++) {
            if (a[j] > a[j + 1]) {
                int t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
                swapped = 1;
            }
        }
        if (swapped) {
            step++;
            printf("Buoc %d:", step);
            for (j = 0; j < n; j++) printf(" %d", a[j]);
            printf("\n");
        }
    }
    return 0;
}
