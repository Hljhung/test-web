#include <stdio.h>

int main(void) {
    int n, i, j, a[105][105], v, top, bot, left, right;
    if (scanf("%d", &n) != 1) return 0;
    v = 1;
    top = 0; bot = n - 1; left = 0; right = n - 1;
    while (top <= bot && left <= right) {
        for (j = left; j <= right; j++) a[top][j] = v++;
        top++;
        for (i = top; i <= bot; i++) a[i][right] = v++;
        right--;
        if (top <= bot) {
            for (j = right; j >= left; j--) a[bot][j] = v++;
            bot--;
        }
        if (left <= right) {
            for (i = bot; i >= top; i--) a[i][left] = v++;
            left++;
        }
    }
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            if (j) printf(" ");
            printf("%d", a[i][j]);
        }
        printf("\n");
    }
    return 0;
}
