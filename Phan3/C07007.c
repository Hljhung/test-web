#include <stdio.h>

static int gcd(int a, int b) {
    while (b) { int t = a % b; a = b; b = t; }
    return a;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    for (int tc = 1; tc <= t; tc++) {
        int a, b, c, d;
        if (scanf("%d %d %d %d", &a, &b, &c, &d) != 4) break;
        int g1 = gcd(a, b), g2 = gcd(c, d);
        int a1 = a / g1, b1 = b / g1, c1 = c / g2, d1 = d / g2;
        int l = b1 / gcd(b1, d1) * d1;
        int p1 = a1 * (l / b1), p2 = c1 * (l / d1);
        int sn = p1 + p2, sd = l, gs = gcd(sn, sd);
        int tn = a1 * d1, td = b1 * c1, gt = gcd(tn, td);
        printf("Case #%d:\n", tc);
        printf("%d/%d %d/%d\n", p1, l, p2, l);
        printf("%d/%d\n", sn / gs, sd / gs);
        printf("%d/%d\n", tn / gt, td / gt);
    }
    return 0;
}
