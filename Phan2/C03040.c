#include <stdio.h>
static int dsum(long long x){
    int s=0;
    while(x){ s+=(int)(x%10); x/=10; }
    return s;
}
int main(void){
    long long n;
    if(scanf("%lld",&n)!=1) return 0;
    int a=dsum(n),b=0,cnt=0;
    long long m=n;
    for(long long p=2;p*p<=m;p++){
        while(m%p==0){ b+=dsum(p); cnt++; m/=p; }
    }
    if(m>1){ b+=dsum(m); cnt++; }
    if(cnt>1&&a==b) printf("YES\n"); else printf("NO\n");
    return 0;
}
