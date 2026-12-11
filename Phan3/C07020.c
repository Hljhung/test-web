#include <stdio.h>

static char p[75][128];

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    int total = 0, best = -1, bestIdx = 0;
    for (int i = 0; i < n; i++) {
        int k = 0, m = 0;
        if (scanf("%127s %d %d", p[i], &k, &m) != 3) return 0;
        int cnt = 0;
        while (m >= k) { m -= k; m += 2; cnt++; }
        total += cnt;
        if (cnt > best) { best = cnt; bestIdx = i; }
    }
    printf("%d\n%s\n", total, p[bestIdx]);
    return 0;
}
