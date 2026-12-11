#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int a[105];
        for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
        int ok = 1;
        for (int i = 0; i < n / 2; i++)
            if (a[i] != a[n - 1 - i]) { ok = 0; break; }
        printf(ok ? "YES\n" : "NO\n");
    }
    return 0;
}
