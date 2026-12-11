#include <stdio.h>

int main(void) {
    long long a;
    if (scanf("%lld", &a) != 1) return 0;
    if (a == 0) { printf("0\n"); return 0; }
    char bits[64];
    int k = 0;
    while (a > 0) { bits[k++] = (char)('0' + a % 2); a /= 2; }
    for (int i = k - 1; i >= 0; i--) putchar(bits[i]);
    putchar('\n');
    return 0;
}
