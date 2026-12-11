#include <stdio.h>
#include <string.h>

static long long gcdll(long long a, long long b) {
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char s[32];
    while (t--) {
        if (scanf("%31s", s) != 1) return 0;
        int n = (int)strlen(s);
        if (n % 2 == 1) { printf("INVALID\n"); continue; }
        int h = n / 2;
        long long a = 0, b = 0;
        for (int i = 0; i < h; i++) a = a * 10 + (s[i] - '0');
        for (int i = h; i < n; i++) b = b * 10 + (s[i] - '0');
        if (a == 0 || b == 0) { printf("0\n"); continue; }
        long long g = gcdll(a, b);
        printf("%lld\n", a / g * b);
    }
    return 0;
}
