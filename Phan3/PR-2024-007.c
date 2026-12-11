#include <stdio.h>
#include <string.h>

static char lab[10005][1024];
static double val[10005];
static int cnt;

static void sortlist(void) {
    for (int i = 0; i < cnt; ++i)
        for (int j = i + 1; j < cnt; ++j)
            if (val[i] > val[j]) {
                char tl[1024];
                double tv = val[i];
                strcpy(tl, lab[i]);
                strcpy(lab[i], lab[j]);
                val[i] = val[j];
                strcpy(lab[j], tl);
                val[j] = tv;
            }
}

static void printlist(void) {
    for (int i = 0; i < cnt; ++i) printf("%s ", lab[i]);
    printf("\n");
    for (int i = 0; i < cnt; ++i) printf("%.3f ", val[i]);
    printf("\n");
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) return 0;
        cnt = n;
        for (int i = 0; i < n; ++i) scanf("%1023s", lab[i]);
        for (int i = 0; i < n; ++i) scanf("%lf", &val[i]);

        sortlist();
        printlist();

        int ok = 1;
        while (cnt) {
            if (!ok) {
                sortlist();
                printlist();
                ok = 1;
            }
            if (cnt >= 2) {
                strcat(lab[0], lab[1]);
                val[0] += val[1];
                for (int i = 1; i < cnt - 1; ++i) {
                    strcpy(lab[i], lab[i + 1]);
                    val[i] = val[i + 1];
                }
            }
            --cnt;
            for (int i = 1; i < cnt; ++i)
                if (val[i] < val[i - 1]) {
                    ok = 0;
                    break;
                }
            printlist();
        }
        printf("\n");
    }
    return 0;
}