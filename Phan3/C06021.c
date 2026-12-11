#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char s[1100];
    while (t--) {
        if (scanf("%s", s) != 1) break;
        int len = (int)strlen(s), ok = 1, even = 0, odd = 0;
        if (s[0] == '0') ok = 0;
        for (int i = 0; i < len; i++) {
            if (s[i] < '0' || s[i] > '9') { ok = 0; break; }
            if ((s[i] - '0') % 2 == 0) even++; else odd++;
        }
        if (!ok) { printf("INVALID\n"); continue; }
        int good = (len % 2 == 0) ? (even > odd) : (odd > even);
        printf("%s\n", good ? "YES" : "NO");
    }
    return 0;
}
