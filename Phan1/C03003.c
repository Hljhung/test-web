#include <stdio.h>
#include <stdlib.h>
int main(void){
    int n,i,j,cnt=0;
    if(scanf("%d",&n)!=1) return 0;
    int lim=1300000;
    char *s=calloc(lim+1,1);
    for(i=2;(long long)i*i<=lim;i++) if(!s[i]) for(j=i*i;j<=lim;j+=i) s[j]=1;
    for(i=2;i<=lim&&cnt<n;i++) if(!s[i]){ printf("%d\n",i); cnt++; }
    free(s);
    return 0;
}
