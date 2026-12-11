#include <stdio.h>

int main(void) {
    int n, a[105], i, j, step = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    for (i = 0; i < n - 1; i++) {
        int mi = i;
        for (j = i + 1; j < n; j++) if (a[j] < a[mi]) mi = j;
        if (mi != i) {
            int t = a[i]; a[i] = a[mi]; a[mi] = t;
        }
        step++;
        printf("Buoc %d:", step);
        for (j = 0; j < n; j++) printf(" %d", a[j]);
        printf("\n");
    }
    return 0;
}
