#include <stdio.h>

static long long conv(const char *s, int from, int to) {
    long long v = 0;
    int i;
    for (i = 0; s[i]; i++) {
        int d = s[i] - '0';
        if (d == from) d = to;
        v = v * 10 + d;
    }
    return v;
}

int main(void) {
    int t;
    char a[64], b[64];
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        scanf("%s %s", a, b);
        printf("%lld %lld\n", conv(a, 6, 5) + conv(b, 6, 5), conv(a, 5, 6) + conv(b, 5, 6));
    }
    return 0;
}
