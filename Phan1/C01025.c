#include <stdio.h>

int main(void) {
    int x1[2], y1[2], x2[2], y2[2], i;
    for (i = 0; i < 2; i++) {
        scanf("%d %d %d %d", &x1[i], &y1[i], &x2[i], &y2[i]);
        if (x1[i] > x2[i]) { int t = x1[i]; x1[i] = x2[i]; x2[i] = t; }
        if (y1[i] > y2[i]) { int t = y1[i]; y1[i] = y2[i]; y2[i] = t; }
    }
    int minx = x1[0] < x1[1] ? x1[0] : x1[1];
    int maxx = x2[0] > x2[1] ? x2[0] : x2[1];
    int miny = y1[0] < y1[1] ? y1[0] : y1[1];
    int maxy = y2[0] > y2[1] ? y2[0] : y2[1];
    int w = maxx - minx, h = maxy - miny;
    int side = w > h ? w : h;
    printf("%d\n", side * side);
    return 0;
}
