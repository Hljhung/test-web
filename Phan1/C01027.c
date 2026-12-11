#include <stdio.h>
static long long gcd(long long a,long long b){ while(b){ long long r=a%b; a=b; b=r; } return a; }
int main(void){
    int t;
    long long a,b;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){ scanf("%lld %lld",&a,&b); printf("%lld\n", gcd(a,b)); }
    return 0;
}
