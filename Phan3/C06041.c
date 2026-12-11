#include <stdio.h>
#include <string.h>

static char s[100005];

int main(void) {
    if (scanf("%100000s", s) != 1) return 0;
    int n = (int)strlen(s), top = 0;
    static char res[100005];
    char mx = 0;
    for (int i = n - 1; i >= 0; i--)
        if (s[i] >= mx) { mx = s[i]; res[top++] = s[i]; }
    for (int i = top - 1; i >= 0; i--) putchar(res[i]);
    putchar('\n');
    return 0;
}
