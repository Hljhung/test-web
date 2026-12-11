#include <stdio.h>
int main(void){
    long long n; int c=0;
    if(scanf("%lld",&n)!=1) return 0;
    if(n==0) c=1;
    while(n>0){ c++; n/=10; }
    printf("%d\n", c);
    return 0;
}
