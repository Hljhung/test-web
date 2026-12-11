#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        int n, a[105], i, j, mx = 0, first = 1;
        int best[105], k = 0;
        scanf("%d", &n);
        for (i = 0; i < n; i++) scanf("%d", &a[i]);
        for (i = 0; i < n; i++) {
            int c = 0;
            for (j = 0; j < n; j++) if (a[j] == a[i]) c++;
            if (c > mx) mx = c;
        }
        for (i = 0; i < n; i++) {
            int c = 0, dup = 0, s;
            for (j = 0; j < n; j++) if (a[j] == a[i]) c++;
            if (c != mx) continue;
            for (s = 0; s < k; s++) if (best[s] == a[i]) dup = 1;
            if (!dup) best[k++] = a[i];
        }
        for (i = 0; i < k; i++) {
            if (!first) printf(" ");
            printf("%d", best[i]);
            first = 0;
        }
        printf("\n");
    }
    return 0;
}
