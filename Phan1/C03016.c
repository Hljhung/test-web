#include <stdio.h>

int main(void){
    int t;
    long long n,a,b,c;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        a=0; b=1;
        /* guard the addition instead of the value, so every Fibonacci number
           representable in long long is reachable */
        while(b<n && a<=9223372036854775807LL-b){ c=a+b; a=b; b=c; }
        printf(b==n?"YES\n":"NO\n");
    }
    return 0;
}