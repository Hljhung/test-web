#include <stdio.h>
#include <ctype.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char line[500];
    for (int tc = 0; tc < t; tc++) {
        if (scanf(" %[^\n]", line) != 1) break;
        char w[50][100];
        int n = 0, i = 0;
        while (line[i]) {
            while (line[i] == ' ') i++;
            if (!line[i]) break;
            int k = 0;
            while (line[i] && line[i] != ' ') w[n][k++] = line[i++];
            w[n][k] = 0;
            n++;
        }
        for (int j = 1; j < n; j++) {
            if (j > 1) printf(" ");
            printf("%c", toupper((unsigned char)w[j][0]));
            for (int k = 1; w[j][k]; k++) printf("%c", tolower((unsigned char)w[j][k]));
        }
        printf(", ");
        for (int k = 0; w[0][k]; k++) printf("%c", toupper((unsigned char)w[0][k]));
        printf("\n");
    }
    return 0;
}
