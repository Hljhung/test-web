#include <stdio.h>
int main(void){
    long long n,last,first;
    if(scanf("%lld",&n)!=1) return 0;
    last=n%10;
    while(n>=10) n/=10;
    first=n;
    printf("%lld %lld\n", first, last);
    return 0;
}
