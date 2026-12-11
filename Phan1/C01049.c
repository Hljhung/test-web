#include <stdio.h>
int main(void){
    int t; long long n; int odd,even,d;
    if(scanf("%d",&t)!=1) return 0;
    while(t--){
        scanf("%lld",&n);
        odd=0; even=0;
        if(n==0) even=1;
        while(n>0){ d=n%10; if(d%2) odd++; else even++; n/=10; }
        printf("%d %d\n", odd, even);
    }
    return 0;
}
