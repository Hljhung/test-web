#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105];
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    for (int i = 0; i < n - 1; i++) {
        int m = i;
        for (int j = i + 1; j < n; j++) if (a[j] < a[m]) m = j;
        int tmp = a[i]; a[i] = a[m]; a[m] = tmp;
        for (int k = 0; k < n; k++) {
            if (k) printf(" ");
            printf("%d", a[k]);
        }
        printf("\n");
    }
    return 0;
}
