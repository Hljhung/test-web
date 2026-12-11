#include <stdio.h>
#include <string.h>

static char buf[1 << 20];
static int off[1100], tlen[1100];

int main(void) {
    size_t n = fread(buf, 1, sizeof(buf) - 1, stdin);
    buf[n] = 0;
    int cnt = 0;
    size_t i = 0;
    while (i < n && cnt < 1100) {
        while (i < n && (buf[i] == ' ' || buf[i] == '\n' || buf[i] == '\t' || buf[i] == '\r')) i++;
        if (i >= n) break;
        off[cnt] = (int)i;
        while (i < n && !(buf[i] == ' ' || buf[i] == '\n' || buf[i] == '\t' || buf[i] == '\r')) i++;
        tlen[cnt] = (int)i - off[cnt];
        cnt++;
    }

    int maxlen = 0;
    for (int k = 0; k < cnt; k++) if (tlen[k] > maxlen) maxlen = tlen[k];
    if (maxlen == 0) return 0;

    for (int k = 0; k < cnt; k++) {
        if (tlen[k] != maxlen) continue;
        int dup = 0;
        for (int m = 0; m < k; m++)
            if (tlen[m] == maxlen && memcmp(buf + off[m], buf + off[k], (size_t)maxlen) == 0) { dup = 1; break; }
        if (dup) continue;
        int times = 0;
        for (int q = k; q < cnt; q++)
            if (tlen[q] == maxlen && memcmp(buf + off[q], buf + off[k], (size_t)maxlen) == 0) times++;
        printf("%.*s %d %d\n", maxlen, buf + off[k], maxlen, times);
    }
    return 0;
}
