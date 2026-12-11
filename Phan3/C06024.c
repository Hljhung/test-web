#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char a[1010], b[1010], r[1012];
    while (t--) {
        if (scanf("%1009s %1009s", a, b) != 2) break;
        int la = (int)strlen(a), lb = (int)strlen(b);
        int i = la - 1, j = lb - 1, k = 0, carry = 0;
        while (i >= 0 || j >= 0 || carry) {
            int s = carry;
            if (i >= 0) s += a[i--] - '0';
            if (j >= 0) s += b[j--] - '0';
            r[k++] = (char)('0' + s % 10);
            carry = s / 10;
        }
        while (k > 1 && r[k - 1] == '0') k--;
        while (k > 0) putchar(r[--k]);
        putchar('\n');
    }
    return 0;
}
