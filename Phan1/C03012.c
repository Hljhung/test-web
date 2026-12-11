#include <stdio.h>
int main(void){
    long long n,a=1,b=1,c;
    if(scanf("%lld",&n)!=1) return 0;
    while(b<n){ c=a+b; a=b; b=c; }
    printf("%d\n",b==n||n==1?1:0);
    return 0;
}
