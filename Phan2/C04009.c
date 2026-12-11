#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105];
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    int first = 1;
    for (int i = 0; i < n; i++)
        if (a[i] % 2 == 0) {
            if (!first) printf(" ");
            printf("%d", a[i]);
            first = 0;
        }
    printf("\n");
    first = 1;
    for (int i = 0; i < n; i++)
        if (a[i] % 2 != 0) {
            if (!first) printf(" ");
            printf("%d", a[i]);
            first = 0;
        }
    printf("\n");
    return 0;
}
