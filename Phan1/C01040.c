#include <stdio.h>
int main(void){
    long long n,i,s=0;
    if(scanf("%lld",&n)!=1) return 0;
    for(i=1;i*i<=n;i++){
        if(n%i==0){ s+=i; if(i!=1 && i!=n/i) s+=n/i; }
    }
    printf("%d\n", (n>1 && s==n) ? 1 : 0);
    return 0;
}
