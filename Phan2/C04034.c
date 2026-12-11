#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        int n, a[1005], i, res[1005], k = 0, mx = -1;
        scanf("%d", &n);
        for (i = 0; i < n; i++) scanf("%d", &a[i]);
        for (i = n - 1; i >= 0; i--) {
            if (a[i] > mx) {
                res[k++] = a[i];
                mx = a[i];
            }
        }
        for (i = k - 1; i >= 0; i--) {
            if (i != k - 1) printf(" ");
            printf("%d", res[i]);
        }
        printf("\n");
    }
    return 0;
}
