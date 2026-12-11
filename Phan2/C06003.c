#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char line[500];
    for (int tc = 0; tc < t; tc++) {
        if (scanf(" %[^\n]", line) != 1) break;
        int cnt = 0, in = 0;
        for (int i = 0; line[i]; i++) {
            if (line[i] == ' ' || line[i] == '\t') in = 0;
            else if (!in) { in = 1; cnt++; }
        }
        printf("%d\n", cnt);
    }
    return 0;
}
