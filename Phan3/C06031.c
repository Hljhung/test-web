#include <stdio.h>
#include <string.h>

int main(void) {
    char s[200];
    if (scanf("%199s", s) != 1) return 0;
    int n = (int)strlen(s), best = 0;
    int dp[200];
    for (int i = 0; i < n; i++) {
        dp[i] = 1;
        for (int j = 0; j < i; j++)
            if (s[j] < s[i] && dp[j] + 1 > dp[i]) dp[i] = dp[j] + 1;
        if (dp[i] > best) best = dp[i];
    }
    printf("%d\n", 26 - best);
    return 0;
}
