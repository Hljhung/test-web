#include <stdio.h>

#define SCALE 1000000000LL

static long long parseNum(const char **pp) {
    const char *p = *pp;
    while (*p && (*p < '0' || *p > '9') && *p != '-') p++;
    int neg = 0;
    if (*p == '-') { neg = 1; p++; }
    long long ip = 0;
    while (*p >= '0' && *p <= '9') { ip = ip * 10 + (*p - '0'); p++; }
    long long frac = 0, mul = SCALE;
    if (*p == '.') {
        int d = 0;
        p++;
        while (*p >= '0' && *p <= '9') {
            if (d < 9) { mul /= 10; frac += (long long)(*p - '0') * mul; d++; }
            p++;
        }
    }
    *pp = p;
    long long v = ip * SCALE + frac;
    return neg ? -v : v;
}

int main(void) {
    static char buf[1 << 20];
    size_t len = fread(buf, 1, sizeof(buf) - 1, stdin);
    buf[len] = 0;
    const char *p = buf;

    long long t = 0;
    while (*p && (*p < '0' || *p > '9')) p++;
    while (*p >= '0' && *p <= '9') t = t * 10 + (*p++ - '0');

    while (t-- > 0) {
        long long x1 = parseNum(&p), y1 = parseNum(&p);
        long long x2 = parseNum(&p), y2 = parseNum(&p);
        long long x3 = parseNum(&p), y3 = parseNum(&p);

        __int128 cr = (__int128)(x2 - x1) * (y3 - y1) - (__int128)(y2 - y1) * (x3 - x1);
        if (cr == 0) { printf("INVALID\n"); continue; }
        if (cr < 0) cr = -cr;

        __int128 s2 = (__int128)SCALE * SCALE;
        __int128 q = (cr * 100 + s2) / (2 * s2);
        unsigned long long v = (unsigned long long)q;
        printf("%llu.%02llu\n", v / 100, v % 100);
    }
    return 0;
}
