#include <stdio.h>
#include <ctype.h>

int main(void) {
    char line[200];
    if (!fgets(line, sizeof line, stdin)) return 0;
    char w[50][60];
    int n = 0, i = 0;
    while (line[i]) {
        while (line[i] == ' ' || line[i] == '\t' || line[i] == '\n' || line[i] == '\r') i++;
        if (!line[i]) break;
        int k = 0;
        while (line[i] && line[i] != ' ' && line[i] != '\t' && line[i] != '\n' && line[i] != '\r')
            w[n][k++] = line[i++];
        w[n][k] = 0;
        n++;
        if (n >= 50) break;
    }
    for (int j = 0; j < n - 1; j++) printf("%c", tolower((unsigned char)w[j][0]));
    for (int k = 0; w[n - 1][k]; k++) printf("%c", tolower((unsigned char)w[n - 1][k]));
    printf("@ptit.edu.vn\n");
    return 0;
}
