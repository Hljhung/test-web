#include <stdio.h>
#include <string.h>

int main(void) {
    char line[2000];
    if (!fgets(line, sizeof line, stdin)) return 0;
    char w[300][200];
    int nw = 0, i = 0;
    while (line[i]) {
        while (line[i] == ' ' || line[i] == '\t' || line[i] == '\n') i++;
        if (!line[i]) break;
        char tmp[200];
        int k = 0;
        while (line[i] && line[i] != ' ' && line[i] != '\t' && line[i] != '\n') tmp[k++] = line[i++];
        tmp[k] = 0;
        int dup = 0;
        for (int j = 0; j < nw; j++) if (strcmp(w[j], tmp) == 0) { dup = 1; break; }
        if (!dup) { strcpy(w[nw], tmp); nw++; }
    }
    for (int j = 0; j < nw; j++) {
        if (j) printf(" ");
        printf("%s", w[j]);
    }
    printf("\n");
    return 0;
}
