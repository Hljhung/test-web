#include <stdio.h>
#define MAXN 10001
static char comp[MAXN];
int main(void){
    int i,j;
    comp[0]=comp[1]=1;
    for(i=2;i*i<MAXN;i++) if(!comp[i]) for(j=i*i;j<MAXN;j+=i) comp[j]=1;
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        int n;
        scanf("%d",&n);
        for(i=2;i<=n/2;i++) if(!comp[i]&&!comp[n-i]) printf("%d %d ",i,n-i);
        printf("\n");
    }
    return 0;
}
