#include <stdio.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char a[50], b[50];
    while (t--) {
        if (scanf("%s %s", a, b) != 2) break;
        int d[5], k = 0;
        for (int i = 0; b[i] && k < 5; i++)
            if (b[i] >= '0' && b[i] <= '9') d[k++] = b[i] - '0';
        if (k < 5) { printf("NO\n"); continue; }
        int inc = 1, same = 1, part = 1, lucky = 1;
        for (int i = 1; i < 5; i++) if (d[i] <= d[i - 1]) inc = 0;
        for (int i = 1; i < 5; i++) if (d[i] != d[0]) same = 0;
        if (!(d[0] == d[1] && d[1] == d[2] && d[3] == d[4])) part = 0;
        for (int i = 0; i < 5; i++) if (d[i] != 6 && d[i] != 8) lucky = 0;
        printf("%s\n", (inc || same || part || lucky) ? "YES" : "NO");
    }
    return 0;
}
