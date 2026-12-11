#include <stdio.h>
#include <stdlib.h>

typedef unsigned long long ull;
typedef __int128 lll;

static ull mulmod(ull a, ull b, ull m) {
    return (ull)((lll)a * b % m);
}

static ull powmod(ull a, ull e, ull m) {
    ull r = 1;
    a %= m;
    while (e) {
        if (e & 1ULL) r = mulmod(r, a, m);
        a = mulmod(a, a, m);
        e >>= 1;
    }
    return r;
}

static int is_prime(ull n) {
    static const ull sp[12] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37};
    int i;
    ull d, x;
    int s, r, ok;
    if (n < 2) return 0;
    for (i = 0; i < 12; i++) {
        if (n % sp[i] == 0) return n == sp[i];
    }
    d = n - 1;
    s = 0;
    while (!(d & 1ULL)) { d >>= 1; s++; }
    for (i = 0; i < 12; i++) {
        x = powmod(sp[i], d, n);
        if (x == 1 || x == n - 1) continue;
        ok = 0;
        for (r = 1; r < s; r++) {
            x = mulmod(x, x, n);
            if (x == n - 1) { ok = 1; break; }
        }
        if (!ok) return 0;
    }
    return 1;
}

static ull gcd_(ull a, ull b) {
    ull t;
    while (b) { t = a % b; a = b; b = t; }
    return a;
}

static ull pollard(ull n) {
    ull x, y, d, c, t;
    if (n % 2 == 0) return 2;
    if (n % 3 == 0) return 3;
    for (c = 1; c < 100; c++) {
        x = 2;
        y = 2;
        d = 1;
        while (d == 1) {
            x = (mulmod(x, x, n) + c) % n;
            y = (mulmod(y, y, n) + c) % n;
            y = (mulmod(y, y, n) + c) % n;
            t = x > y ? x - y : y - x;
            d = gcd_(t, n);
        }
        if (d != n) return d;
    }
    return n;
}

static ull fac[128];
static int nf;

static void factor(ull n) {
    ull d;
    if (n == 1) return;
    if (is_prime(n)) { fac[nf++] = n; return; }
    d = pollard(n);
    factor(d);
    factor(n / d);
}

static int cmpull(const void *a, const void *b) {
    ull x = *(const ull *)a;
    ull y = *(const ull *)b;
    if (x < y) return -1;
    if (x > y) return 1;
    return 0;
}

int main(void) {
    int t, i, j;
    ull n;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        if (scanf("%llu", &n) != 1) break;
        nf = 0;
        factor(n);
        qsort(fac, nf, sizeof(ull), cmpull);
        i = 0;
        while (i < nf) {
            j = i;
            while (j < nf && fac[j] == fac[i]) j++;
            printf("%llu %d\n", fac[i], j - i);
            i = j;
        }
        printf("\n");
    }
    return 0;
}
