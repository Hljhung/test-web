#include <stdio.h>

int main(void) {
    char s[64];
    int isp[10] = {0, 0, 1, 1, 0, 1, 0, 1, 0, 0};
    int cnt[10] = {0}, order[10], k = 0, i;
    if (scanf("%s", s) != 1) return 0;
    for (i = 0; s[i]; i++) {
        int d = s[i] - '0';
        if (!isp[d]) continue;
        if (cnt[d] == 0) order[k++] = d;
        cnt[d]++;
    }
    for (i = 0; i < k; i++) printf("%d %d\n", order[i], cnt[order[i]]);
    return 0;
}
