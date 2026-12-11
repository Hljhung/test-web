#include <stdio.h>

static int ok;
static long long r[3][2];

int main(void) {
    int i, a, b, c;
    long long w[3], h[3];
    for (i = 0; i < 3; i++) {
        if (scanf("%lld %lld", &r[i][0], &r[i][1]) != 2) return 0;
    }
    for (i = 0; i < 3; i++) {
        int j, k;
        for (j = 0; j < 3; j++) {
            if (j == i) continue;
            for (k = 0; k < 3; k++) {
                if (k == i || k == j) continue;
                for (a = 0; a < 2; a++) {
                    for (b = 0; b < 2; b++) {
                        for (c = 0; c < 2; c++) {
                            w[0] = a ? r[i][1] : r[i][0];
                            h[0] = a ? r[i][0] : r[i][1];
                            w[1] = b ? r[j][1] : r[j][0];
                            h[1] = b ? r[j][0] : r[j][1];
                            w[2] = c ? r[k][1] : r[k][0];
                            h[2] = c ? r[k][0] : r[k][1];
                            if (h[0] == h[1] && h[1] == h[2] && w[0] + w[1] + w[2] == h[0]) ok = 1;
                            if (w[0] == w[1] && w[1] == w[2] && h[0] + h[1] + h[2] == w[0]) ok = 1;
                            if (w[0] == w[1] + w[2] && h[1] == h[2] && h[0] + h[1] == w[0]) ok = 1;
                            if (h[0] == h[1] + h[2] && w[1] == w[2] && w[0] + w[1] == h[0]) ok = 1;
                        }
                    }
                }
            }
        }
    }
    printf("%s\n", ok ? "YES" : "NO");
    return 0;
}
