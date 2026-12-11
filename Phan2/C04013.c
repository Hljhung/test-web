#include <stdio.h>

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int a[105];
    for (int i = 0; i < n; i++) if (scanf("%d", &a[i]) != 1) break;
    int cnt[105] = {0};
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (a[j] == a[i]) cnt[i]++;
    int total = 0;
    for (int i = 0; i < n; i++) if (cnt[i] == 1) total++;
    printf("%d\n", total);
    int first = 1;
    for (int i = 0; i < n; i++)
        if (cnt[i] == 1) {
            if (!first) printf(" ");
            printf("%d", a[i]);
            first = 0;
        }
    printf("\n");
    return 0;
}
