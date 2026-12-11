#include <stdio.h>
#include <string.h>

static char s[512], tmp[512];

static int addstr(const char *a, int na, const char *b, int nb, char *out) {
    int i = na - 1, j = nb - 1, k = 0, carry = 0;
    while (i >= 0 || j >= 0 || carry) {
        int v = carry;
        if (i >= 0) v += a[i--] - '0';
        if (j >= 0) v += b[j--] - '0';
        out[k++] = (char)('0' + v % 10);
        carry = v / 10;
    }
    for (int x = 0; x < k / 2; x++) { char t = out[x]; out[x] = out[k - 1 - x]; out[k - 1 - x] = t; }
    out[k] = 0;
    return k;
}

int main(void) {
    if (scanf("%511s", s) != 1) return 0;
    int n = (int)strlen(s);
    while (n > 1) {
        int h = n / 2;
        int m = addstr(s, h, s + h, n - h, tmp);
        int st = 0;
        while (st < m - 1 && tmp[st] == '0') st++;
        printf("%s\n", tmp + st);
        for (int i = st; i <= m; i++) s[i - st] = tmp[i];
        n = m - st;
    }
    return 0;
}
