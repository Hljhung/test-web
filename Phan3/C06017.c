#include <stdio.h>
#include <string.h>

int main(void) {
    char l1[4000], l2[4000];
    if (!fgets(l1, sizeof l1, stdin)) return 0;
    if (!fgets(l2, sizeof l2, stdin)) l2[0] = 0;

    char w1[200][50], w2[200][50], res[200][50];
    int n1 = 0, n2 = 0, nr = 0;

    char *p = strtok(l1, " \t\r\n");
    while (p && n1 < 200) { strncpy(w1[n1], p, 49); w1[n1][49] = 0; n1++; p = strtok(NULL, " \t\r\n"); }
    p = strtok(l2, " \t\r\n");
    while (p && n2 < 200) { strncpy(w2[n2], p, 49); w2[n2][49] = 0; n2++; p = strtok(NULL, " \t\r\n"); }

    for (int i = 0; i < n1; i++) {
        int in2 = 0;
        for (int j = 0; j < n2; j++) if (strcmp(w1[i], w2[j]) == 0) { in2 = 1; break; }
        if (in2) continue;
        int dup = 0;
        for (int j = 0; j < nr; j++) if (strcmp(w1[i], res[j]) == 0) { dup = 1; break; }
        if (!dup) { strncpy(res[nr], w1[i], 49); res[nr][49] = 0; nr++; }
    }

    for (int i = 0; i < nr; i++)
        for (int j = i + 1; j < nr; j++)
            if (strcmp(res[j], res[i]) < 0) {
                char tmp[50];
                strcpy(tmp, res[i]); strcpy(res[i], res[j]); strcpy(res[j], tmp);
            }

    for (int i = 0; i < nr; i++) printf("%s%s", i ? " " : "", res[i]);
    printf("\n");
    return 0;
}
