#include <stdio.h>
int main(void){
    long long a,b;
    if(scanf("%lld %lld",&a,&b)!=2) return 0;
    if(b==0){ printf("0\n"); return 0; }
    printf("%lld %lld %lld %.2f %lld\n", a+b, a-b, a*b, (double)a/(double)b, a%b);
    return 0;
}
