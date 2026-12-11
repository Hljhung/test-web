#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105];
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    for (int i = n - 1; i >= 0; i--) {
        printf("%d", a[i]);
        if (i) printf(" ");
    }
    printf("\n");
    return 0;
}
