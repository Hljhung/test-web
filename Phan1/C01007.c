#include <stdio.h>
int main(void){
    long long a,b;
    if(scanf("%lld %lld",&a,&b)!=2) return 0;
    printf("%lld\n%lld\n%lld\n%lld\n%lld\n%.2f\n", a+b, a-b, a*b, a/b, a%b, (double)a/(double)b);
    return 0;
}
