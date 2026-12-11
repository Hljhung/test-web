#include <stdio.h>
int main(void){
    long long n,s=0;
    if(scanf("%lld",&n)!=1) return 0;
    if(n<0) n=-n;
    while(n>0){ s+=n%10; n/=10; }
    printf("%lld\n", s);
    return 0;
}
