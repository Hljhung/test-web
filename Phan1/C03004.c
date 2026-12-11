#include <stdio.h>
int main(void){
    long long a,b,x,y,r;
    if(scanf("%lld %lld",&a,&b)!=2) return 0;
    x=a; y=b;
    while(y){ r=x%y; x=y; y=r; }
    printf("%lld\n%lld\n",x,a/x*b);
    return 0;
}
