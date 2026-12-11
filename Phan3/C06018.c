#include <stdio.h>
#include <string.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char l1[3000], l2[3000];
    for (int tc = 0; tc < t; tc++) {
        if (scanf(" %[^\n]", l1) != 1) break;
        if (scanf(" %[^\n]", l2) != 1) l2[0] = 0;

        char w1[300][210], w2[300][210], res[300][210];
        int n1 = 0, n2 = 0, nr = 0;
        char *p = strtok(l1, " \t\r\n");
        while (p && n1 < 300) { strncpy(w1[n1], p, 209); w1[n1][209] = 0; n1++; p = strtok(NULL, " \t\r\n"); }
        p = strtok(l2, " \t\r\n");
        while (p && n2 < 300) { strncpy(w2[n2], p, 209); w2[n2][209] = 0; n2++; p = strtok(NULL, " \t\r\n"); }

        for (int i = 0; i < n1; i++) {
            int found = 0;
            for (int j = 0; j < n2; j++) if (strcmp(w1[i], w2[j]) == 0) { found = 1; break; }
            if (found) continue;
            for (int j = 0; j < nr; j++) if (strcmp(w1[i], res[j]) == 0) { found = 1; break; }
            if (!found) { strncpy(res[nr], w1[i], 209); res[nr][209] = 0; nr++; }
        }

        for (int i = 0; i < nr; i++)
            for (int j = i + 1; j < nr; j++)
                if (strcmp(res[j], res[i]) < 0) {
                    char tmp[210];
                    strcpy(tmp, res[i]);
                    strcpy(res[i], res[j]);
                    strcpy(res[j], tmp);
                }

        for (int i = 0; i < nr; i++) printf("%s%s", i ? " " : "", res[i]);
        printf("\n");
    }
    return 0;
}
