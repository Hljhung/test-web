#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    char s[64];
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        scanf("%s", s);
        int len = (int)strlen(s), i, odd = 0, even = 0;
        for (i = 0; i < len; i++) {
            int d = s[i] - '0';
            if (d % 2) odd++;
            else even++;
        }
        if ((s[len - 1] - '0') % 2 == 1 && odd > even) printf("YES\n");
        else printf("NO\n");
    }
    return 0;
}
