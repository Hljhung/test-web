#include <stdio.h>
#include <string.h>

static char buf[1 << 21];
static int off[10005], tlen[10005];

int main(void) {
    size_t n = fread(buf, 1, sizeof(buf) - 1, stdin);
    buf[n] = 0;
    int cnt = 0;
    size_t i = 0;
    while (i < n && cnt < 10005) {
        while (i < n && (buf[i] == ' ' || buf[i] == '\n' || buf[i] == '\t' || buf[i] == '\r')) i++;
        if (i >= n) break;
        off[cnt] = (int)i;
        while (i < n && !(buf[i] == ' ' || buf[i] == '\n' || buf[i] == '\t' || buf[i] == '\r')) i++;
        tlen[cnt] = (int)i - off[cnt];
        cnt++;
    }

    int maxlen = 0;
    for (int k = 0; k < cnt; k++) {
        int L = tlen[k], ok = 1;
        for (int p = 0; p < L / 2; p++)
            if (buf[off[k] + p] != buf[off[k] + L - 1 - p]) { ok = 0; break; }
        if (ok && L > maxlen) maxlen = L;
    }
    if (maxlen == 0) return 0;

    int sel[10005], ns = 0;
    for (int k = 0; k < cnt; k++) {
        if (tlen[k] != maxlen) continue;
        int L = tlen[k], ok = 1;
        for (int p = 0; p < L / 2; p++)
            if (buf[off[k] + p] != buf[off[k] + L - 1 - p]) { ok = 0; break; }
        if (!ok) continue;
        int dup = 0;
        for (int m = 0; m < ns; m++)
            if (tlen[sel[m]] == L && memcmp(buf + off[sel[m]], buf + off[k], (size_t)L) == 0) { dup = 1; break; }
        if (!dup) sel[ns++] = k;
    }

    for (int m = 0; m < ns; m++) {
        int k = sel[m], times = 0;
        for (int q = 0; q < cnt; q++)
            if (tlen[q] == tlen[k] && memcmp(buf + off[q], buf + off[k], (size_t)tlen[k]) == 0) times++;
        printf("%.*s %d\n", tlen[k], buf + off[k], times);
    }
    return 0;
}
