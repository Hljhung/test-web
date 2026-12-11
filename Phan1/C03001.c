#include <stdio.h>
int main(void){
    int t; long long n;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        int s=0;
        while(n>0){ s+=(int)(n%10); n/=10; }
        printf(s%10==0?"YES\n":"NO\n");
    }
    return 0;
}
