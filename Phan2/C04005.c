#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int a[105];
        int mx = -1;
        for (int i = 0; i < n; i++) {
            if (scanf("%d", &a[i]) != 1) break;
            if (a[i] > mx) mx = a[i];
        }
        printf("%d\n", mx);
        int first = 1;
        for (int i = 0; i < n; i++)
            if (a[i] == mx) {
                if (!first) printf(" ");
                printf("%d", i);
                first = 0;
            }
        printf("\n");
    }
    return 0;
}
