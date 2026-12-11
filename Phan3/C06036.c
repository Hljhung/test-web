#include <stdio.h>
#include <string.h>

static char buf[200005];

int main(void) {
    size_t n = fread(buf, 1, sizeof(buf) - 1, stdin);
    buf[n] = 0;
    while (n > 0 && (buf[n - 1] == '\n' || buf[n - 1] == '\r')) buf[--n] = 0;
    if (n == 0) { printf("0\n"); return 0; }
    printf("%zu\n", n - 1);
    return 0;
}
