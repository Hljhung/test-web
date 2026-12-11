#include <stdio.h>

int main(void) {
    int n, i, j, top, bot, left, right, fi;
    unsigned long long a[15][15];
    unsigned long long f[200];
    if (scanf("%d", &n) != 1) return 0;
    if (n < 1) n = 1;
    if (n > 14) n = 14;
    f[0] = 0; f[1] = 1;
    for (fi = 2; fi < 200; fi++) f[fi] = f[fi - 1] + f[fi - 2];
    fi = 0;
    top = 0; bot = n - 1; left = 0; right = n - 1;
    while (top <= bot && left <= right) {
        for (j = left; j <= right; j++) a[top][j] = f[fi++];
        top++;
        for (i = top; i <= bot; i++) a[i][right] = f[fi++];
        right--;
        if (top <= bot) {
            for (j = right; j >= left; j--) a[bot][j] = f[fi++];
            bot--;
        }
        if (left <= right) {
            for (i = bot; i >= top; i--) a[i][left] = f[fi++];
            left++;
        }
    }
    for (i = 0; i < n; i++) {
        for (j = 0; j < n; j++) {
            if (j) printf(" ");
            printf("%llu", a[i][j]);
        }
        printf("\n");
    }
    return 0;
}
