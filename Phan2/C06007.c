#include <stdio.h>
#include <string.h>

int main(void) {
    char s1[1000], s2[200];
    if (!fgets(s1, sizeof s1, stdin)) return 0;
    if (!fgets(s2, sizeof s2, stdin)) return 0;
    s1[strcspn(s1, "\n")] = 0;
    s2[strcspn(s2, "\n")] = 0;
    char out[1000];
    int len = 0, i = 0;
    while (s1[i]) {
        while (s1[i] == ' ') i++;
        if (!s1[i]) break;
        char tmp[200];
        int k = 0;
        while (s1[i] && s1[i] != ' ') tmp[k++] = s1[i++];
        tmp[k] = 0;
        if (strcmp(tmp, s2) != 0) {
            if (len) out[len++] = ' ';
            for (int j = 0; j < k; j++) out[len++] = tmp[j];
        }
    }
    out[len] = 0;
    printf("%s\n", out);
    return 0;
}
