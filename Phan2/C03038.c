#include <stdio.h>
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        long long n,p,res=0,m;
        scanf("%lld %lld",&n,&p);
        m=p;
        while(m<=n){ res+=n/m; m*=p; }
        printf("%lld\n",res);
    }
    return 0;
}
