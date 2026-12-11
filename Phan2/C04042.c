#include <stdio.h>
#include <stdlib.h>

typedef struct { long long v; int idx; } Pair;

static int cmp(const void *a, const void *b) {
    const Pair *x = a, *y = b;
    if (x->v != y->v) return (x->v < y->v) ? -1 : 1;
    return x->idx - y->idx;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        static Pair p[100005];
        int n, i, best = 1 << 30;
        long long ans = 0;
        scanf("%d", &n);
        for (i = 0; i < n; i++) {
            scanf("%lld", &p[i].v);
            p[i].idx = i;
        }
        qsort(p, n, sizeof(Pair), cmp);
        for (i = 0; i + 1 < n; i++) {
            if (p[i].v == p[i + 1].v && p[i].idx < best) {
                best = p[i].idx;
                ans = p[i].v;
            }
        }
        if (best == (1 << 30)) printf("NO\n");
        else printf("%lld\n", ans);
    }
    return 0;
}
