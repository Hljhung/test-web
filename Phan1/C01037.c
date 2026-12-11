#include <stdio.h>
int main(void){
    long long a,b;
    if(scanf("%lld %lld",&a,&b)!=2) return 0;
    if(a>b){ long long t=a; a=b; b=t; }
    printf("%lld\n", (a+b)*(b-a+1)/2);
    return 0;
}
