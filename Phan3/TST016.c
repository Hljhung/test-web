#include <stdio.h>
#include <string.h>

int main(void) {
    char s[1000005];
    size_t n = fread(s, 1, sizeof(s) - 1, stdin);
    s[n] = 0;
    char st[1000005];
    int top = 0;
    for (size_t i = 0; i < n; i++) {
        char ch = s[i];
        if (ch == '(' || ch == '[' || ch == '{') { st[top++] = ch; continue; }
        if (ch == ')') {
            if (top > 0 && st[top - 1] == '(') top--;
            else { printf("0\n"); return 0; }
        } else if (ch == ']') {
            if (top > 0 && st[top - 1] == '[') top--;
            else { printf("0\n"); return 0; }
        } else if (ch == '}') {
            if (top > 0 && st[top - 1] == '{') top--;
            else { printf("0\n"); return 0; }
        } else if (ch == '\'' || ch == '"') {
            if (top > 0 && st[top - 1] == ch) top--;
            else st[top++] = ch;
        }
    }
    printf("%d\n", top == 0 ? 1 : 0);
    return 0;
}
