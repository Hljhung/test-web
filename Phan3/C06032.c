#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    while (t--) {
        int m;
        if (scanf("%d", &m) != 1) break;
        char w[12][16];
        for (int i = 0; i < m; i++) scanf("%15s", w[i]);
        char cat[128];
        for (int i = 0; i < m; i++)
            for (int j = i + 1; j < m; j++) {
                char ab[32], ba[32];
                strcpy(ab, w[i]); strcat(ab, w[j]);
                strcpy(ba, w[j]); strcat(ba, w[i]);
                if (strcmp(ba, ab) < 0) {
                    char tmp[16];
                    strcpy(tmp, w[i]); strcpy(w[i], w[j]); strcpy(w[j], tmp);
                }
            }
        cat[0] = 0;
        for (int i = 0; i < m; i++) strcat(cat, w[i]);
        printf("%s\n", cat);
    }
    return 0;
}

