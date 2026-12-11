#include <stdio.h>

int main(void) {
    int n, i, j, cnt = 0;
    static int g[12][12];
    char s[32];
    if (scanf("%d", &n) != 1) return 0;
    for (i = 0; i < n; i++) {
        scanf("%s", s);
        for (j = 0; j < n; j++) g[i][j] = s[j] - '0';
    }
    for (i = 0; i < n; i++)
        for (j = 0; j < n; j++)
            cnt += g[i][j] ^ g[i + 1][j] ^ g[i][j + 1] ^ g[i + 1][j + 1];
    printf("%d\n", cnt);
    return 0;
}
