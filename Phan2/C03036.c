#include <stdio.h>
#include <string.h>
int main(void){
    int t;
    char s[32];
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%s",s);
        int n=strlen(s),ok=1,sum=0;
        for(int i=0;i<n;i++){
            int d=s[i]-'0';
            if(d%2==0) ok=0;
            sum+=d;
        }
        if(sum%2==0) ok=0;
        for(int i=0;i<n/2&&ok;i++) if(s[i]!=s[n-1-i]) ok=0;
        printf("%s\n",ok?"YES":"NO");
    }
    return 0;
}
