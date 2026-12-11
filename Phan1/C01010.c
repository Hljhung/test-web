#include <stdio.h>
int main(void){
    long long n;
    if(scanf("%lld",&n)!=1) return 0;
    printf("%lld %lld %lld\n", n/365, (n%365)/7, (n%365)%7);
    return 0;
}
