#include <stdio.h>
#include <stdlib.h>

typedef struct { int t, d; } Task;

static int cmp(const void *a, const void *b) {
    const Task *x = a, *y = b;
    if (x->t != y->t) return x->t - y->t;
    return x->d - y->d;
}

int main(void) {
    int n, i;
    long long now = 0;
    Task a[105];
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) scanf("%d %d", &a[i].t, &a[i].d);
    qsort(a, n, sizeof(Task), cmp);
    for (i = 0; i < n; i++) {
        if (now < a[i].t) now = a[i].t;
        now += a[i].d;
    }
    printf("%lld\n", now);
    return 0;
}
