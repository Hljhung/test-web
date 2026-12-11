#include <stdio.h>

static int isp(int x) {
    int i;
    if (x < 2) return 0;
    for (i = 2; i * i <= x; i++) if (x % i == 0) return 0;
    return 1;
}

int main(void) {
    int n, i, j, a[35][35], best = -1, bi = 0;
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) for (j = 0; j < n; j++) scanf("%d", &a[i][j]);
    for (i = 0; i < n; i++) {
        int c = 0;
        for (j = 0; j < n; j++) if (isp(a[i][j])) c++;
        if (c > best) { best = c; bi = i; }
    }
    printf("%d\n", bi + 1);
    {
        int first = 1;
        for (j = 0; j < n; j++) {
            if (!isp(a[bi][j])) continue;
            if (!first) printf(" ");
            printf("%d", a[bi][j]);
            first = 0;
        }
        printf("\n");
    }
    return 0;
}
