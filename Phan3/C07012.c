#include <stdio.h>
#include <string.h>

struct item {
    int id;
    char name[256];
    char group[256];
    double profit;
};

static struct item a[1005];

static void trim(char *s) {
    int n = (int)strlen(s);
    while (n > 0 && (s[n - 1] == ' ' || s[n - 1] == '\t' || s[n - 1] == '\r' || s[n - 1] == '\n')) s[--n] = 0;
}

int main(void) {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    getchar();
    for (int i = 0; i < n; i++) {
        char buf[256];
        if (!fgets(buf, sizeof(buf), stdin)) return 0;
        trim(buf);
        a[i].id = i + 1;
        strcpy(a[i].name, buf);
        if (!fgets(buf, sizeof(buf), stdin)) return 0;
        trim(buf);
        strcpy(a[i].group, buf);
        double buy = 0, sell = 0;
        if (scanf("%lf %lf", &buy, &sell) != 2) return 0;
        getchar();
        a[i].profit = sell - buy;
    }
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (a[j].profit > a[i].profit) { struct item tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    for (int i = 0; i < n; i++)
        printf("%d %s %s %.2f\n", a[i].id, a[i].name, a[i].group, a[i].profit);
    return 0;
}
