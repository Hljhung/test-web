#include <stdio.h>

int main(void) {
    int d[10] = {1, 2, 5, 10, 20, 50, 100, 200, 500, 1000};
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int n;
        if (scanf("%d", &n) != 1) break;
        int c = 0;
        for (int i = 9; i >= 0; i--) {
            c += n / d[i];
            n %= d[i];
        }
        printf("%d\n", c);
    }
    return 0;
}
