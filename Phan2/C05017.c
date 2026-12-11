#include <stdio.h>

int main(void) {
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 0; tc < t; tc++) {
        int n, m, i, j, a[105][105], top, bot, left, right, first = 1;
        scanf("%d %d", &n, &m);
        for (i = 0; i < n; i++) for (j = 0; j < m; j++) scanf("%d", &a[i][j]);
        top = 0; bot = n - 1; left = 0; right = m - 1;
        while (top <= bot && left <= right) {
            for (j = left; j <= right; j++) { if (!first) printf(" "); printf("%d", a[top][j]); first = 0; }
            top++;
            for (i = top; i <= bot; i++) { if (!first) printf(" "); printf("%d", a[i][right]); first = 0; }
            right--;
            if (top <= bot) {
                for (j = right; j >= left; j--) { if (!first) printf(" "); printf("%d", a[bot][j]); first = 0; }
                bot--;
            }
            if (left <= right) {
                for (i = bot; i >= top; i--) { if (!first) printf(" "); printf("%d", a[i][left]); first = 0; }
                left++;
            }
        }
        printf("\n");
    }
    return 0;
}
