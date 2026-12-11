#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105];
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    int mn = 1000000001, mn2 = 1000000001;
    for (int i = 0; i < n; i++) {
        if (a[i] < mn) { mn2 = mn; mn = a[i]; }
        else if (a[i] > mn && a[i] < mn2) mn2 = a[i];
    }
    printf("%d %d\n", mn, mn2);
    return 0;
}
