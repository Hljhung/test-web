#include <stdio.h>
#include <string.h>

static long long coef[20005];

static void parse(const char *line) {
    int i = 0, n = (int)strlen(line);
    while (i < n) {
        while (i < n && (line[i] < '0' || line[i] > '9') && line[i] != '-') i++;
        if (i >= n) break;
        int sign = 1;
        if (line[i] == '-') { sign = -1; i++; }
        long long v = 0;
        int got = 0;
        while (i < n && line[i] >= '0' && line[i] <= '9') { v = v * 10 + (line[i] - '0'); i++; got = 1; }
        if (!got) break;
        while (i < n && line[i] != 'x') i++;
        int e = 0;
        if (i < n) {
            i++;
            if (i < n && line[i] == '*') i++;
            if (i < n && line[i] == '^') {
                i++;
                int s2 = 1;
                if (i < n && line[i] == '-') { s2 = -1; i++; }
                int ev = 0;
                while (i < n && line[i] >= '0' && line[i] <= '9') { ev = ev * 10 + (line[i] - '0'); i++; }
                e = s2 * ev;
            }
        }
        if (e >= 0 && e < 20005) coef[e] += sign * v;
    }
}

/* đọc dòng kế tiếp bỏ qua dòng trắng; trả về 0 nếu hết input */
static int nextLine(char *buf, int sz) {
    while (fgets(buf, sz, stdin)) {
        int blank = 1;
        for (char *q = buf; *q; q++)
            if (*q != ' ' && *q != '\t' && *q != '\r' && *q != '\n') { blank = 0; break; }
        if (!blank) return 1;
    }
    return 0;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    getchar();
    static char line[200005];
    for (int tc = 0; tc < t; tc++) {
        memset(coef, 0, sizeof(coef));
        for (int k = 0; k < 2; k++) {
            if (!nextLine(line, sizeof(line))) return 0;
            parse(line);
        }
        int first = 1;
        for (int e = 20004; e >= 0; e--) {
            if (coef[e] == 0) continue;
            if (!first) printf(" + ");
            first = 0;
            printf("%lld*x^%d", coef[e], e);
        }
        printf("\n");
    }
    return 0;
}
