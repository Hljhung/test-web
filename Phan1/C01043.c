#include <stdio.h>
int main(void){
    long long n,m,s=0;
    long long f[10];
    int i;
    f[0]=1;
    for(i=1;i<10;i++) f[i]=f[i-1]*i;
    if(scanf("%lld",&n)!=1) return 0;
    m=n;
    while(m>0){ s+=f[m%10]; m/=10; }
    printf("%d\n", s==n ? 1 : 0);
    return 0;
}
