#include <stdio.h>

#define MAXV 100000

static int prime[MAXV + 1];

static void sieve(void) {
    int i, j;
    for (i = 2; i <= MAXV; i++) prime[i] = 1;
    for (i = 2; (long long)i * i <= MAXV; i++) {
        if (!prime[i]) continue;
        for (j = i * i; j <= MAXV; j += i) prime[j] = 0;
    }
}

int main(void) {
    int t, tc;
    sieve();
    if (scanf("%d", &t) != 1) return 0;
    for (tc = 1; tc <= t; tc++) {
        int n, i, j, a[25][25], top, bot, left, right, v = 2;
        scanf("%d", &n);
        top = 0; bot = n - 1; left = 0; right = n - 1;
        while (top <= bot && left <= right) {
            for (j = left; j <= right; j++) { while (!prime[v]) v++; a[top][j] = v++; }
            top++;
            for (i = top; i <= bot; i++) { while (!prime[v]) v++; a[i][right] = v++; }
            right--;
            if (top <= bot) {
                for (j = right; j >= left; j--) { while (!prime[v]) v++; a[bot][j] = v++; }
                bot--;
            }
            if (left <= right) {
                for (i = bot; i >= top; i--) { while (!prime[v]) v++; a[i][left] = v++; }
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
