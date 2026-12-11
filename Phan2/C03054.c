#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    char s[64], r[64];
    if (scanf("%d", &t) != 1) return 0;
    while (t-- > 0) {
        int i, k = 0, bad = 0;
        scanf("%s", s);
        for (i = 0; s[i]; i++) {
            char c = s[i];
            if (c == '0' || c == '8' || c == '9') r[k++] = '0';
            else if (c == '1') r[k++] = '1';
            else { bad = 1; break; }
        }
        if (bad) {
            printf("INVALID\n");
            continue;
        }
        r[k] = 0;
        i = 0;
        while (i < k && r[i] == '0') i++;
        if (i == k) printf("INVALID\n");
        else printf("%s\n", r + i);
    }
    return 0;
}
