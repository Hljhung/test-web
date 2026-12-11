#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105], used[105] = {0};
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    for (int i = 0; i < n; i++) {
        if (used[i]) continue;
        int cnt = 0;
        for (int j = i; j < n; j++)
            if (a[j] == a[i]) { cnt++; used[j] = 1; }
        printf("%d %d\n", a[i], cnt);
    }
    return 0;
}
