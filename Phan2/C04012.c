#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105];
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    int used[105] = {0};
    int first = 1, any = 0;
    for (int i = 0; i < n; i++) {
        if (used[i]) continue;
        int cnt = 0;
        for (int j = i; j < n; j++)
            if (a[j] == a[i]) { cnt++; used[j] = 1; }
        if (cnt > 1) {
            if (!first) printf(" ");
            printf("%d", a[i]);
            first = 0;
            any = 1;
        }
    }
    if (!any) printf("0");
    printf("\n");
    return 0;
}
