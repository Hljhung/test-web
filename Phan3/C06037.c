#include <stdio.h>
#include <string.h>

int main(void) {
    char s[80];
    if (scanf("%79s", s) != 1) return 0;
    int p[26][2], n = (int)strlen(s), cnt = 0;
    for (int i = 0; i < 26; i++) p[i][0] = p[i][1] = -1;
    for (int i = 0; i < n; i++) {
        int c = s[i] - 'A';
        if (c < 0 || c > 25) continue;
        if (p[c][0] < 0) p[c][0] = i;
        else p[c][1] = i;
    }
    for (int a = 0; a < 26; a++) {
        if (p[a][0] < 0 || p[a][1] < 0) continue;
        for (int b = a + 1; b < 26; b++) {
            if (p[b][0] < 0 || p[b][1] < 0) continue;
            int x1 = p[a][0], x2 = p[a][1], y1 = p[b][0], y2 = p[b][1];
            if ((x1 < y1 && y1 < x2 && x2 < y2) || (y1 < x1 && x1 < y2 && y2 < x2)) cnt++;
        }
    }
    printf("%d\n", cnt);
    return 0;
}
