#include <stdio.h>
#include <stdlib.h>
int main(void){
    int n,i,j,cnt=0,f=1;
    if(scanf("%d",&n)!=1) return 0;
    char *s=calloc(n+1,1);
    for(i=2;(long long)i*i<n;i++) if(!s[i]) for(j=i*i;j<n;j+=i) s[j]=1;
    for(i=2;i<n;i++){
        if(s[i]) continue;
        int t=i,sum=0;
        while(t){ sum+=t%10; t/=10; }
        if(sum%5) continue;
        if(!f) printf(" ");
        printf("%d",i);
        f=0; cnt++;
    }
    printf("\n%d\n",cnt);
    free(s);
    return 0;
}
