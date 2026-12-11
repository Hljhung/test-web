#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char s[520];
    while (t--) {
        if (scanf("%s", s) != 1) break;
        int len = (int)strlen(s), ok = 1;
        for (int i = 0; i < len; i++) {
            int d = s[i] - '0';
            if (d != 2 && d != 3 && d != 5 && d != 7) { ok = 0; break; }
            if (s[i] != s[len - 1 - i]) { ok = 0; break; }
        }
        printf("%s\n", ok ? "YES" : "NO");
    }
    return 0;
}
