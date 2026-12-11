#include <stdio.h>
#include <ctype.h>

int main(void) {
    char line[2000];
    if (!fgets(line, sizeof line, stdin)) return 0;
    int letters = 0, digits = 0, other = 0;
    for (int i = 0; line[i] && line[i] != '\n'; i++) {
        unsigned char c = (unsigned char)line[i];
        if (isalpha(c)) letters++;
        else if (isdigit(c)) digits++;
        else other++;
    }
    printf("%d %d %d\n", letters, digits, other);
    return 0;
}
