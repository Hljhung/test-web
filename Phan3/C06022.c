#include <stdio.h>
#include <ctype.h>
#include <string.h>

static void lower(char *s) {
    for (int i = 0; s[i]; i++) s[i] = (char)tolower((unsigned char)s[i]);
}

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char s1[1200], s2[120];
    for (int tc = 1; tc <= t; tc++) {
        if (scanf(" %[^\n]", s1) != 1) break;
        if (scanf(" %[^\n]", s2) != 1) break;
        char key[120];
        strcpy(key, s2);
        lower(key);
        printf("Test %d: ", tc);
        char w[200][210];
        int n = 0, i = 0;
        while (s1[i]) {
            while (s1[i] == ' ') i++;
            if (!s1[i]) break;
            int k = 0;
            while (s1[i] && s1[i] != ' ') w[n][k++] = s1[i++];
            w[n][k] = 0;
            n++;
            if (n >= 200) break;
        }
        int first = 1;
        for (int j = 0; j < n; j++) {
            char tmp[210];
            strcpy(tmp, w[j]);
            lower(tmp);
            if (strcmp(tmp, key) == 0) continue;
            printf("%s%s", first ? "" : " ", w[j]);
            first = 0;
        }
        printf("\n");
    }
    return 0;
}
