#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        char s[64];
        if (scanf("%63s", s) != 1) break;
        int n = (int)strlen(s), diff = 0;
        for (int i = 0; i < n / 2; i++)
            if (s[i] != s[n - 1 - i]) diff++;
        if (diff == 1) printf("YES\n");
        else if (diff == 0) printf("%s\n", (n % 2) ? "YES" : "NO");
        else printf("NO\n");
    }
    return 0;
}
