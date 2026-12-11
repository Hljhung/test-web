#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 1; tc <= t; tc++) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int a[105], b[105];
        for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
        for (int i = 0; i < n; i++) if (scanf("%d", &b[i]) != 1) break;
        for (int i = 1; i < n; i++) {
            int k = a[i], j = i - 1;
            while (j >= 0 && a[j] > k) { a[j + 1] = a[j]; j--; }
            a[j + 1] = k;
        }
        for (int i = 1; i < n; i++) {
            int k = b[i], j = i - 1;
            while (j >= 0 && b[j] < k) { b[j + 1] = b[j]; j--; }
            b[j + 1] = k;
        }
        printf("Test %d:", tc);
        for (int i = 0; i < n; i++) printf(" %d %d", a[i], b[i]);
        printf("\n");
    }
    return 0;
}
