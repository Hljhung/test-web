#include <stdio.h>
int main(void){
    int t;
    long long n,s;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        if(n<0) n=-n;
        s=0;
        while(n>0){ s+=n%10; n/=10; }
        printf("%lld\n", s);
    }
    return 0;
}
