#include <stdio.h>
unsigned long long d;
int main(void){
    int t;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        unsigned long long n,k=0;
        scanf("%llu",&n);
        while(!(n&1ULL)){ n>>=1; k++; }
        if(!k){ printf("0\n"); continue; }
        d=1;
        for(unsigned long long p=3;p<=n/p;p+=2){
            if(n%p) continue;
            unsigned long long c=0;
            while(n%p==0){ n/=p; c++; }
            d*=(c+1);
        }
        if(n>1) d*=2;
        printf("%llu\n",k*d);
    }
    return 0;
}