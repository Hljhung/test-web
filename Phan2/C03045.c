#include <stdio.h>
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        long long n,best=0;
        scanf("%lld",&n);
        for(long long p=2;p*p<=n;p++){
            while(n%p==0){ n/=p; best=p; }
        }
        if(n>1) best=n;
        printf("%lld\n",best);
    }
    return 0;
}
