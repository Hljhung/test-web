#include <stdio.h>

static double myabs(double x) { return x < 0 ? -x : x; }

static double mysqrt(double x) {
    if (x <= 0) return 0;
    double r = x;
    for (int i = 0; i < 80; i++) r = 0.5 * (r + x / r);
    return r;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        double x1, y1, x2, y2, x3, y3;
        if (scanf("%lf %lf %lf %lf %lf %lf", &x1, &y1, &x2, &y2, &x3, &y3) != 6) break;
        double cr = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
        if (myabs(cr) < 1e-9) {
            printf("INVALID\n");
            continue;
        }
        double a = mysqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
        double b = mysqrt((x3 - x2) * (x3 - x2) + (y3 - y2) * (y3 - y2));
        double c = mysqrt((x1 - x3) * (x1 - x3) + (y1 - y3) * (y1 - y3));
        printf("%.3f\n", a + b + c);
    }
    return 0;
}
