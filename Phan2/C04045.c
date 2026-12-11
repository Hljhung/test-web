#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    static int a[300], used[300];
    int t;
    if (scanf("%d", &t) != 1) return 0;
    {
        char line[4096];
        fgets(line, sizeof line, stdin);
        while (t-- > 0) {
            int n = 0, i, ev = 0, od = 0;
            char *p;
            if (!fgets(line, sizeof line, stdin)) break;
            p = strtok(line, " \t\r\n");
            while (p) {
                a[n++] = atoi(p);
                p = strtok(NULL, " \t\r\n");
            }
            for (i = 0; i < n; i++) {
                if (a[i] % 2 == 0) ev++;
                else od++;
            }
            if ((n % 2 == 0 && ev > od) || (n % 2 == 1 && od > ev)) printf("YES\n");
            else printf("NO\n");
        }
    }
    (void)used;
    return 0;
}
