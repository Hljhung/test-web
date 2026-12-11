#include <stdio.h>
static int deg[100005];
int main(void){
    int n,a,b;
    if(scanf("%d",&n)!=1) return 0;
    for(int i=0;i<n-1;i++){
        scanf("%d %d",&a,&b);
        if(a>=1&&a<=n) deg[a]++;
        if(b>=1&&b<=n) deg[b]++;
    }
    int ok=0;
    for(int i=1;i<=n;i++) if(deg[i]==n-1){ ok=1; break; }
    printf("%s\n",ok?"Yes":"No");
    return 0;
}
