#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char s[520];
    while (t--) {
        if (scanf("%s", s) != 1) break;
        int len = (int)strlen(s), ok = 1, sum = 0;
        for (int i = 0; i < len; i++) {
            if (s[i] != s[len - 1 - i]) { ok = 0; break; }
            sum += s[i] - '0';
        }
        if (s[0] != '8' || s[len - 1] != '8') ok = 0;
        if (sum % 10 != 0) ok = 0;
        printf("%s\n", ok ? "YES" : "NO");
    }
    return 0;
}
