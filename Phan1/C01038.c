#include <stdio.h>
int main(void){
    long long n;
    int d[20],k=0,i;
    if(scanf("%lld",&n)!=1) return 0;
    while(n>0){ d[k++]=n%10; n/=10; }
    int t=d[0]; d[0]=d[k-1]; d[k-1]=t;
    long long r=0;
    for(i=k-1;i>=0;i--) r=r*10+d[i];
    printf("%lld\n", r);
    return 0;
}
