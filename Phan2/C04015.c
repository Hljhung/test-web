#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 1; tc <= t; tc++) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int a[105], used[105] = {0};
        for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
        printf("Test %d:\n", tc);
        for (int i = 0; i < n; i++) {
            if (used[i]) continue;
            int cnt = 0;
            for (int j = i; j < n; j++)
                if (a[j] == a[i]) { cnt++; used[j] = 1; }
            printf("%d xuat hien %d lan\n", a[i], cnt);
        }
    }
    return 0;
}
