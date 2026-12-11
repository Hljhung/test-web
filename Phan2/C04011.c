#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int mx = -1, cnt = 0;
        for (int i = 0; i < n; i++) {
            int x;
            if (scanf("%d", &x) != 1) break;
            if (x >= mx) { cnt++; mx = x; }
        }
        printf("%d\n", cnt);
    }
    return 0;
}
