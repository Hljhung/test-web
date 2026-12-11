#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char s[1100];
    while (t--) {
        if (scanf("%s", s) != 1) break;
        int len = (int)strlen(s), ok = 1;
        if (s[0] == '0') ok = 0;
        for (int i = 0; i < len && ok; i++)
            if (s[i] < '0' || s[i] > '9') ok = 0;
        if (!ok) { printf("INVALID\n"); continue; }
        int have[10] = {0}, all = 1;
        for (int i = 0; i < len; i++) have[s[i] - '0'] = 1;
        for (int d = 0; d < 10; d++) if (!have[d]) all = 0;
        printf("%s\n", all ? "YES" : "NO");
    }
    return 0;
}
