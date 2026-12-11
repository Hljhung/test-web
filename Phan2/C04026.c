#include <stdio.h>

int main(void) {
    int n, a[105], i, j, step = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    for (i = 0; i < n - 1; i++) {
        int swapped = 0;
        for (j = i + 1; j < n; j++) {
            if (a[j] < a[i]) {
                int t = a[i]; a[i] = a[j]; a[j] = t;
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
