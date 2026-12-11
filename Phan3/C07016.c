#include <stdio.h>
#include <string.h>

static char name[1005][128], dob[1005][64];
static double tot[1005];
static int id[1005];

static void readline(char *buf, int sz) {
    int c;
    int i = 0;
    while ((c = getchar()) != EOF && (c == '\n' || c == '\r' || c == ' ' || c == '\t'));
    if (c == EOF) { buf[0] = 0; return; }
    buf[i++] = (char)c;
    while ((c = getchar()) != EOF && c != '\n') { if (i < sz - 1) buf[i++] = (char)c; }
    while (i > 0 && (buf[i - 1] == '\r' || buf[i - 1] == ' ' || buf[i - 1] == '\t')) i--;
    buf[i] = 0;
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    for (int i = 0; i < n; i++) {
        readline(name[i], sizeof(name[i]));
        readline(dob[i], sizeof(dob[i]));
        double a = 0, b = 0, c = 0;
        scanf("%lf %lf %lf", &a, &b, &c);
        tot[i] = a + b + c;
        id[i] = i + 1;
    }
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (tot[j] > tot[i] + 1e-9) {
                double dt = tot[i]; tot[i] = tot[j]; tot[j] = dt;
                int ti = id[i]; id[i] = id[j]; id[j] = ti;
                char tb[128];
                strcpy(tb, name[i]); strcpy(name[i], name[j]); strcpy(name[j], tb);
                strcpy(tb, dob[i]); strcpy(dob[i], dob[j]); strcpy(dob[j], tb);
            }
    for (int i = 0; i < n; i++)
        printf("%d %s %s %.1f\n", id[i], name[i], dob[i], tot[i]);
    return 0;
}

