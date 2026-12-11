#include <stdio.h>
#include <stdlib.h>
int main(void){
    int n,i,j;
    if(scanf("%d",&n)!=1) return 0;
    if(n<3) return 0;
    char *s=calloc(n+1,1);
    for(i=2;(long long)i*i<=n;i++) if(!s[i]) for(j=i*i;j<=n;j+=i) s[j]=1;
    for(i=2;i<n;i++) if(!s[i]) printf("%d\n",i);
    free(s);
    return 0;
}
