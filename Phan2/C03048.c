#include <stdio.h>
#include <string.h>
int main(void){
    int t;
    char s[32];
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%s",s);
        int n=strlen(s),ev=0,od=0;
        for(int i=0;i<n;i++){
            if((s[i]-'0')%2==0) ev++; else od++;
        }
        printf("%s\n",((s[n-1]-'0')%2==0&&ev>od)?"YES":"NO");
    }
    return 0;
}
