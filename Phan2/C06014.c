#include <stdio.h>
#include <ctype.h>

int main(void) {
    int t;
    if (scanf("%d", &t) != 1) return 0;
    char line[500];
    for (int tc = 0; tc < t; tc++) {
        if (scanf(" %[^\n]", line) != 1) break;
        int first = 1, i = 0;
        while (line[i]) {
            while (line[i] == ' ') i++;
            if (!line[i]) break;
            char w[100];
            int k = 0;
            while (line[i] && line[i] != ' ') w[k++] = line[i++];
            w[k] = 0;
            if (!first) printf(" ");
            printf("%c", toupper((unsigned char)w[0]));
            for (int j = 1; j < k; j++) printf("%c", tolower((unsigned char)w[j]));
            first = 0;
        }
        printf("\n");
    }
    return 0;
}
