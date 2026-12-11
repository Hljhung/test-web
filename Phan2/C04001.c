#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int first = 1;
        for (int i = 0; i < n; i++) {
            int x;
            if (scanf("%d", &x) != 1) break;
            if (x % 2 == 0) {
                if (!first) printf(" ");
                printf("%d", x);
                first = 0;
            }
        }
        printf("\n");
    }
    return 0;
}
