#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        char s[32];
        if (scanf("%31s", s) != 1) break;
        int n = (int)strlen(s);
        int ok = ((s[0] - '0') * 2 == (s[n - 1] - '0')) ||
                 ((s[n - 1] - '0') * 2 == (s[0] - '0'));
        if (ok) {
            int i = 1, j = n - 2;
            while (i < j) {
                if (s[i] != s[j]) { ok = 0; break; }
                i++;
                j--;
            }
        }
        printf(ok ? "YES\n" : "NO\n");
    }
    return 0;
}
