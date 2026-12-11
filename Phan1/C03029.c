#include <stdio.h>
int main(void){
    int t;
    char s[64];
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        if(scanf("%63s",s)!=1) break;
        int n=0,ok=1;
        while(s[n]) n++;
        if(n==0) ok=0;
        else {
            if((s[n-1]-'0')%2) ok=0;
            for(int i=0;i<n&&ok;i++) if((s[i]-'0')%2) ok=0;
        }
        printf("%s\n",ok?"YES":"NO");
    }
    return 0;
}