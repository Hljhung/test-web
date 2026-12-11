#include <stdio.h>
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        long long n,m;
        scanf("%lld",&n);
        m=n;
        printf("%lld = ",m);
        int first=1;
        for(long long p=2;p*p<=n;p++){
            if(n%p) continue;
            int c=0;
            while(n%p==0){ n/=p; c++; }
            if(!first) printf(" * ");
            printf("%lld^%d",p,c);
            first=0;
        }
        if(n>1){
            if(!first) printf(" * ");
            printf("%lld^1",n);
        }
        printf("\n");
    }
    return 0;
}
