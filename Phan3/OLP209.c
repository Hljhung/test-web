#include <stdio.h>
#include <limits.h>

static int coins[512];
static int nc = 0;
static int f[100005];
static int qs[1005];

static void gen(int cur) {
    if (cur > 100000) return;
    if (cur > 0) coins[nc++] = cur;
    for (int d = 1; d <= 3; d++) gen(cur * 10 + d);
}

int main(void) {
    gen(0);
    for (int i = 0; i < nc; i++)
        for (int j = i + 1; j < nc; j++)
            if (coins[j] < coins[i]) { int t = coins[i]; coins[i] = coins[j]; coins[j] = t; }
    int t;
    if (scanf("%d", &t) != 1) return 0;
    int mx = 0;
    for (int i = 0; i < t; i++) { scanf("%d", &qs[i]); if (qs[i] > mx) mx = qs[i]; }
    f[0] = 0;
    for (int i = 1; i <= mx; i++) f[i] = INT_MAX / 2;
    for (int i = 1; i <= mx; i++)
        for (int k = 0; k < nc && coins[k] <= i; k++)
            if (f[i - coins[k]] + 1 < f[i]) f[i] = f[i - coins[k]] + 1;
    for (int i = 0; i < t; i++) printf("%d\n", f[qs[i]]);
    return 0;
}
