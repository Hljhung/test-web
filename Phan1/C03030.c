#include <stdio.h>

static int n, d[10], cnt;

static void gen(int pos) {
    int i, start;
    if (pos == n) {
        if (cnt++) printf(" ");
        for (i = 0; i < n; i++) printf("%d", d[i]);
        return;
    }
    start = (pos == 0) ? 1 : d[pos - 1];
    for (i = start; i <= 9; i++) {
        d[pos] = i;
        gen(pos + 1);
    }
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        if (scanf("%d", &n) != 1) return 0;
        cnt = 0;
        gen(0);
        printf("\n");
    }
    return 0;
}
