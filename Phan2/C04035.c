#include <stdio.h>
#include <stdlib.h>

typedef struct { int u, d; } P;

static int cmpa(const void *a, const void *b) {
    const P *x = a, *y = b;
    return x->u - y->u;
}

static int cmpd(const void *a, const void *b) {
    const P *x = a, *y = b;
    return y->d - x->d;
}

int main(void) {
    static P g1[25005], g2[25005];
    int n, i, n1 = 0, n2 = 0;
    long long m1 = 0, m2 = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) {
        int u, d;
        scanf("%d %d", &u, &d);
        if (u <= d) { g1[n1].u = u; g1[n1].d = d; n1++; }
        else { g2[n2].u = u; g2[n2].d = d; n2++; }
    }
    qsort(g1, n1, sizeof(P), cmpa);
    qsort(g2, n2, sizeof(P), cmpd);
    for (i = 0; i < n1 + n2; i++) {
        P cur = (i < n1) ? g1[i] : g2[i - n1];
        m1 += cur.u;
        m2 = (m2 > m1 ? m2 : m1) + cur.d;
    }
    printf("%lld\n", m2);
    return 0;
}
