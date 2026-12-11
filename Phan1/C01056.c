#include <stdio.h>
#include <string.h>
int main(void){
    int t,i;
    char s[64];
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%s", s);
        int ok=1;
        for(i=1;i<(int)strlen(s);i++) if(s[i]<s[i-1]){ ok=0; break; }
        printf("%s\n", ok ? "YES" : "NO");
    }
    return 0;
}
