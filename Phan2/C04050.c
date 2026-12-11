#include <stdio.h>

int main(void) {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    int A[1005] = {0}, B[1005] = {0};
    for (int i = 0; i < n; i++) { int x; if (scanf("%d", &x) != 1) break; A[x] = 1; }
    for (int i = 0; i < m; i++) { int x; if (scanf("%d", &x) != 1) break; B[x] = 1; }
    int first = 1;
    for (int i = 0; i < 1000; i++) if (A[i] && B[i]) { if (!first) printf(" "); printf("%d", i); first = 0; }
    printf("\n");
    first = 1;
    for (int i = 0; i < 1000; i++) if (A[i] && !B[i]) { if (!first) printf(" "); printf("%d", i); first = 0; }
    printf("\n");
    first = 1;
    for (int i = 0; i < 1000; i++) if (!A[i] && B[i]) { if (!first) printf(" "); printf("%d", i); first = 0; }
    printf("\n");
    return 0;
}
