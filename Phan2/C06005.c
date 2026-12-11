#include <stdio.h>
#include <ctype.h>
#include <string.h>

int main(void) {
    char line[5000];
    if (!fgets(line, sizeof line, stdin)) return 0;
    char w[600][100];
    int cnt[600], nw = 0;
    int i = 0;
    while (line[i]) {
        while (line[i] && (line[i] == ' ' || line[i] == '\t' || line[i] == '\n')) i++;
        if (!line[i]) break;
        char tmp[100];
        int k = 0;
        while (line[i] && line[i] != ' ' && line[i] != '\t' && line[i] != '\n') {
            tmp[k++] = (char)tolower((unsigned char)line[i]);
            i++;
        }
        tmp[k] = 0;
        int f = -1;
        for (int j = 0; j < nw; j++) if (strcmp(w[j], tmp) == 0) { f = j; break; }
        if (f < 0) { strcpy(w[nw], tmp); cnt[nw] = 1; nw++; }
        else cnt[f]++;
    }
    for (int j = 0; j < nw; j++) printf("%s %d\n", w[j], cnt[j]);
    return 0;
}
