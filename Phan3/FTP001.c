#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            int v = (j >= i) ? (j - i) : 0;
            printf(j ? " %d" : "%d", v);
        }
        printf("\n");
    }
    return 0;
}
