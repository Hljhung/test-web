#include <stdio.h>

static double a[100005], b[100005], c[100005], ar[100005], ix[100005];

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    for (int i = 0; i < n; i++) {
        scanf("%lf %lf %lf", &a[i], &b[i], &c[i]);
        ar[i] = (a[i] + b[i] + c[i]) * (-a[i] + b[i] + c[i]) * (a[i] - b[i] + c[i]) * (a[i] + b[i] - c[i]);
        ix[i] = i;
    }
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (ar[j] < ar[i] - 1e-12) {
                double t;
                t = ar[i]; ar[i] = ar[j]; ar[j] = t;
                t = ix[i]; ix[i] = ix[j]; ix[j] = t;
            }
    for (int i = 0; i < n; i++) {
        int p = (int)(ix[i] + 0.5);
        printf("%g %g %g\n", a[p], b[p], c[p]);
    }
    return 0;
}
