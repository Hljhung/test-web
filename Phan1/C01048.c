#include <stdio.h>
int main(void){
    long long n; int odd=0,even=0,d;
    if(scanf("%lld",&n)!=1) return 0;
    if(n==0) even=1;
    while(n>0){ d=n%10; if(d%2) odd++; else even++; n/=10; }
    printf("%d %d\n", odd, even);
    return 0;
}
