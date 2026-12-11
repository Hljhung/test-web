#include <stdio.h>
int main(void){
    long long n,p=1;
    if(scanf("%lld",&n)!=1) return 0;
    while(n>0){ p*=n%10; n/=10; }
    printf("%lld\n", p);
    return 0;
}
