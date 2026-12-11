#include <stdio.h>

int main(void) {
    int t, tc;
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, i, j, a[25][25], v, top, bot, left, right;
        scanf("%d", &n);
        v = n * n;
        top = 0; bot = n - 1; left = 0; right = n - 1;
        while (top <= bot && left <= right) {
            for (j = left; j <= right; j++) a[top][j] = v--;
            top++;
            for (i = top; i <= bot; i++) a[i][right] = v--;
            right--;
            if (top <= bot) {
                for (j = right; j >= left; j--) a[bot][j] = v--;
                bot--;
            }
            if (left <= right) {
                for (i = bot; i >= top; i--) a[i][left] = v--;
                left++;
            }
        }
        printf("Test %d:\n", tc);
        for (i = 0; i < n; i++) {
            for (j = 0; j < n; j++) {
                if (j) printf(" ");
                printf("%d", a[i][j]);
            }
            printf("\n");
        }
    }
    return 0;
}
