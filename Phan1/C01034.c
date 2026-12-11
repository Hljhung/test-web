#include <stdio.h>
#include <math.h>
int main(void){
    long long m,n,r,a,b,i;
    if(scanf("%lld %lld",&m,&n)!=2) return 0;
    if(m>n){ long long t=m; m=n; n=t; }
    a=(long long)sqrt((double)m);
    b=(long long)sqrt((double)n);
    while(a*a>m) a--;
    while((a+1)*(a+1)<=m) a++;
    while(b*b>n) b--;
    while((b+1)*(b+1)<=n) b++;
    if(a*a<m) a++;
    if(b<a){ printf("0\n"); return 0; }
    printf("%lld\n", b-a+1);
    for(i=a;i<=b;i++) printf("%lld\n", i*i);
    return 0;
}
