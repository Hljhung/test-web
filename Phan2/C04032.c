#include <stdio.h>

static int nondec(long long x) {
    int prev = 10;
    if (x == 0) return 1;
    while (x > 0) {
        int d = (int)(x % 10);
        if (d > prev) return 0;
        prev = d;
        x /= 10;
    }
    return 1;
}

int main(void) {
    static long long val[100005];
    static int cnt[100005];
    int n = 0, i, j;
    long long x;
    while (scanf("%lld", &x) == 1) {
        if (!nondec(x)) continue;
        for (i = 0; i < n; i++) if (val[i] == x) break;
        if (i < n) cnt[i]++;
        else { val[n] = x; cnt[n] = 1; n++; }
    }
    for (i = 0; i < n; i++) {
        int best = i;
        for (j = i + 1; j < n; j++) if (cnt[j] > cnt[best]) best = j;
        if (best != i) {
            long long tv = val[i]; val[i] = val[best]; val[best] = tv;
            int tc = cnt[i]; cnt[i] = cnt[best]; cnt[best] = tc;
        }
    }
    for (i = 0; i < n; i++) printf("%lld %d\n", val[i], cnt[i]);
    return 0;
}
