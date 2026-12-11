#include <stdio.h>
#include <string.h>

int val(char ch) {
    if (ch == 'I') return 1;
    if (ch == 'V') return 5;
    if (ch == 'X') return 10;
    if (ch == 'L') return 50;
    if (ch == 'C') return 100;
    if (ch == 'D') return 500;
    if (ch == 'M') return 1000;
    return 0;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        char s[1000];
        if (scanf("%999s", s) != 1) break;
        int n = (int)strlen(s), sum = 0;
        for (int i = n - 1; i >= 0; i--) {
            int v = val(s[i]);
            if (i + 1 < n && v < val(s[i + 1])) sum -= v;
            else sum += v;
        }
        printf("%d\n", sum);
    }
    return 0;
}
