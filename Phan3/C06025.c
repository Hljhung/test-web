#include <stdio.h>
#include <string.h>

static int cmpNum(const char *a, int la, const char *b, int lb) {
    if (la != lb) return la > lb ? 1 : -1;
    return strcmp(a, b);
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char a[1010], b[1010], r[1012];
    while (t--) {
        if (scanf("%1009s %1009s", a, b) != 2) break;
        int la = (int)strlen(a), lb = (int)strlen(b);
        if (cmpNum(a, la, b, lb) < 0) {
            char tmp[1010];
            strcpy(tmp, a);
            strcpy(a, b);
            strcpy(b, tmp);
            int lt = la; la = lb; lb = lt;
        }
        int i = la - 1, j = lb - 1, k = 0, borrow = 0;
        while (i >= 0) {
            int s = (a[i] - '0') - borrow - (j >= 0 ? b[j] - '0' : 0);
            if (s < 0) { s += 10; borrow = 1; } else borrow = 0;
            r[k++] = (char)('0' + s);
            i--; j--;
        }
        while (k > 1 && r[k - 1] == '0') k--;
        while (k > 0) putchar(r[--k]);
        putchar('\n');
    }
    return 0;
}
