#include <stdio.h>

int main(void) {
    int n, a[105], cnt[105] = {0}, i, j, k = 0, res[105];
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d", &a[i]);
    for (i = 0; i < n; i++) {
        cnt[i] = 1;
        for (j = 0; j < n; j++) {
            if (j != i && a[j] == a[i]) cnt[i]++;
        }
    }
    for (i = 0; i < n; i++) {
        int dup = 0, t;
        for (t = 0; t < k; t++) if (res[t] == a[i]) dup = 1;
        if (cnt[i] > 1 && !dup) res[k++] = a[i];
    }
    printf("%d\n", k);
    for (i = 0; i < k; i++) {
        if (i) printf(" ");
        printf("%d", res[i]);
    }
    printf("\n");
    return 0;
}
