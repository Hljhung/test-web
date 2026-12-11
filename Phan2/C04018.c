#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        int n, a[35], i, c = 0;
        scanf("%d", &n);
        for (i = 0; i < n; i++) scanf("%d", &a[i]);
        for (i = 1; i < n; i++) if (a[i] == a[i - 1]) c++;
        printf("%d\n", c);
    }
    return 0;
}
