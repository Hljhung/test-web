#include <stdio.h>
#include <string.h>

static int mul(char *s, int n, int k, char *out) {
    int carry = 0, len = 0;
    for (int i = n - 1; i >= 0; i--) {
        int v = (s[i] - '0') * k + carry;
        out[len++] = (char)('0' + v % 10);
        carry = v / 10;
    }
    while (carry > 0) {
        out[len++] = (char)('0' + carry % 10);
        carry /= 10;
    }
    if (len != n) return 0;
    for (int i = 0; i < len / 2; i++) {
        char t = out[i]; out[i] = out[len - 1 - i]; out[len - 1 - i] = t;
    }
    out[len] = 0;
    return 1;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        char s[128], dbl[256], p[128];
        if (scanf("%127s", s) != 1) break;
        int n = (int)strlen(s);
        strcpy(dbl, s);
        strcat(dbl, s);
        int ok = 1;
        for (int k = 2; k <= n && ok; k++) {
            if (!mul(s, n, k, p)) { ok = 0; break; }
            if (strncmp(dbl, p, n) != 0 && strstr(dbl, p) == NULL) ok = 0;
        }
        printf("%s\n", ok ? "YES" : "NO");
    }
    return 0;
}
